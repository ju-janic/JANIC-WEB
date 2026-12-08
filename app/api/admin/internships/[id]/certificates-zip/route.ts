import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import prisma from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/admin-only";
import { buildCertificatePdf } from "@/lib/certificates/generate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const safeName = (s: string) => s.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "_") || "certificate";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const { id } = await params;
    const list = await prisma.internshipParticipant.findMany({
      where: { internshipId: id, status: "ISSUED" },
      include: { internship: true },
      orderBy: [{ category: "asc" }, { fullName: "asc" }],
    });
    if (list.length === 0) {
      return NextResponse.json({ success: false, error: "No certificates to download" }, { status: 404 });
    }

    const projectIds = Array.from(new Set(list.map((x) => x.projectId).filter(Boolean) as string[]));
    const projects = await prisma.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, summary: true },
    });
    const summaries = new Map(projects.map((x) => [x.id, x.summary]));

    const zip = new JSZip();
    for (const p of list) {
      const bytes = await buildCertificatePdf(p, p.projectId ? summaries.get(p.projectId) : null);
      zip.file(`${safeName(p.fullName)}-${p.certificateCode}.pdf`, bytes);
    }
    const out = await zip.generateAsync({ type: "uint8array" });

    return new Response(out as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="JANIC-Certificates.zip"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error creating ZIP";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
