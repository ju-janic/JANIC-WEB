import React from "react";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/permissions/roles";
import { KpiRow } from "@/components/admin/KpiRow";
import { InternshipManager } from "@/components/admin/InternshipManager";

export const dynamic = "force-dynamic";

export default async function AdminInternshipsPage() {
  await requireAuth();

  const [internships, applications] = await Promise.all([
    prisma.internship.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }] }),
    prisma.internshipApplication.findMany({
      orderBy: { createdAt: "desc" },
      include: { internship: { select: { title: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-foreground tracking-tight">
          Internships Management
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Add internship positions shown on the public Internships page and review student applications.
        </p>
      </div>

      <KpiRow
        items={[
          { title: "Internships", value: internships.length, sub: "all listed" },
          { title: "Open", value: internships.filter((i) => i.isActive).length, sub: "visible" },
          { title: "Applications", value: applications.length, sub: "total" },
          { title: "New", value: applications.filter((a) => a.status === "NEW").length, sub: "to review" },
        ]}
      />

      <InternshipManager
        initialInternships={JSON.parse(JSON.stringify(internships))}
        initialApplications={JSON.parse(JSON.stringify(applications))}
      />
    </div>
  );
}
