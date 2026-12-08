import React from "react";
import { notFound } from "next/navigation";
import { ContentStatus, ProjectType } from "@prisma/client";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/permissions/roles";
import { CertificateManager } from "@/components/admin/CertificateManager";

export const dynamic = "force-dynamic";

export default async function InternshipCertificatesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAuth();
  const { id } = await params;

  const internship = await prisma.internship.findUnique({ where: { id } });
  if (!internship) notFound();

  const [participants, projects] = await Promise.all([
    prisma.internshipParticipant.findMany({
      where: { internshipId: id },
      orderBy: [{ category: "asc" }, { fullName: "asc" }],
    }),
    prisma.project.findMany({
      where: { status: ContentStatus.PUBLISHED, projectType: ProjectType.INNOVATION },
      select: {
        category: true,
        _count: { select: { members: { where: { isActive: true } } } },
      },
    }),
  ]);

  const map = new Map<string, number>();
  for (const p of projects) {
    map.set(p.category, (map.get(p.category) || 0) + p._count.members);
  }
  const categories = Array.from(map, ([name, count]) => ({ name, count })).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  return (
    <CertificateManager
      internship={{
        id: internship.id,
        title: internship.title,
        startDate: internship.startDate ? internship.startDate.toISOString().slice(0, 10) : "",
        endDate: internship.endDate ? internship.endDate.toISOString().slice(0, 10) : "",
        isCompleted: internship.isCompleted,
      }}
      participants={participants.map((p) => ({
        id: p.id,
        fullName: p.fullName,
        projectTitle: p.projectTitle,
        category: p.category,
        certificateCode: p.certificateCode,
        status: p.status,
      }))}
      categories={categories}
    />
  );
}
