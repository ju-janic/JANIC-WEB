import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ContentStatus, ProjectType } from "@prisma/client";
import prisma from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/admin-only";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

function randomSuffix(n = 6) {
  return Array.from(crypto.randomBytes(n), (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const categories: string[] = Array.isArray(body?.categories)
      ? body.categories.filter((c: unknown): c is string => typeof c === "string")
      : [];

    const internship = await prisma.internship.findUnique({ where: { id } });
    if (!internship) {
      return NextResponse.json({ success: false, error: "Internship not found" }, { status: 404 });
    }

    const existing = await prisma.internshipParticipant.findMany({
      where: { internshipId: id },
      select: { projectMemberId: true, fullName: true },
    });
    const seenIds = new Set(existing.map((e) => e.projectMemberId).filter(Boolean) as string[]);
    const seenNames = new Set(existing.map((e) => norm(e.fullName)));

    const members = await prisma.projectMember.findMany({
      where: {
        isActive: true,
        projectId: { not: null },
        project: {
          is: {
            status: ContentStatus.PUBLISHED,
            projectType: ProjectType.INNOVATION,
            ...(categories.length ? { category: { in: categories } } : {}),
          },
        },
      },
      include: { project: { select: { title: true, category: true } } },
      orderBy: { name: "asc" },
    });

    const yy = String((internship.startDate ?? new Date()).getUTCFullYear()).slice(-2);
    let seq = existing.length;
    let skipped = 0;
    const rows = [];

    for (const m of members) {
      const key = norm(m.name);
      if (seenIds.has(m.id) || seenNames.has(key)) {
        skipped++;
        continue;
      }
      seenIds.add(m.id);
      seenNames.add(key);
      seq++;
      rows.push({
        internshipId: id,
        projectMemberId: m.id,
        projectId: m.projectId,
        fullName: m.name.trim().replace(/\s+/g, " "),
        role: m.role,
        projectTitle: m.project?.title ?? null,
        category: m.project?.category ?? null,
        certificateCode: `JANIC-INT${yy}-${String(seq).padStart(4, "0")}-${randomSuffix()}`,
      });
    }

    const result = rows.length
      ? await prisma.internshipParticipant.createMany({ data: rows, skipDuplicates: true })
      : { count: 0 };

    return NextResponse.json({ success: true, created: result.count, skipped });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Import failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
