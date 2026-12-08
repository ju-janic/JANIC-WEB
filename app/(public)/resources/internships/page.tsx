import React from "react";
import Link from "next/link";
import { SectionHero } from "@/components/layout/SectionHero";
import { InternshipApplicationForm } from "@/components/forms/InternshipApplicationForm";
import prisma from "@/lib/db/prisma";
import {
  Briefcase,
  Calendar,
  MapPin,
  Clock,
  Building2,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Users,
} from "lucide-react";

export const metadata = {
  title: "Internships | JANIC Resources",
  description:
    "Browse internship placements for Jazeera University students and apply directly through JANIC.",
};

export const dynamic = "force-dynamic";

async function loadInternships() {
  try {
    return await prisma.internship.findMany({
      where: { isActive: true },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });
  } catch (err) {
    console.error("Error loading internships:", err);
    return [];
  }
}


const fmtDate = (d: Date | null) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })
    : null;

async function loadCompleted() {
  try {
    const list = await prisma.internship.findMany({
      where: { isCompleted: true },
      orderBy: [{ endDate: "desc" }, { createdAt: "desc" }],
      include: {
        participants: {
          where: { status: "ISSUED" },
          orderBy: [{ category: "asc" }, { projectTitle: "asc" }, { fullName: "asc" }],
          select: { id: true, fullName: true, category: true, projectTitle: true },
        },
      },
    });

    return list
      .filter((i) => i.participants.length > 0)
      .map((i) => {
        const cats = new Map<string, Map<string, string[]>>();
        for (const p of i.participants) {
          const c = p.category || "Other";
          const t = p.projectTitle || "Project";
          if (!cats.has(c)) cats.set(c, new Map());
          const projects = cats.get(c)!;
          if (!projects.has(t)) projects.set(t, []);
          projects.get(t)!.push(p.fullName);
        }
        return {
          id: i.id,
          title: i.title,
          organization: i.organization,
          description: i.description,
          startDate: i.startDate,
          endDate: i.endDate,
          total: i.participants.length,
          projectCount: new Set(i.participants.map((p) => p.projectTitle)).size,
          categories: Array.from(cats, ([name, projects]) => ({
            name,
            projects: Array.from(projects, ([title, students]) => ({ title, students })),
            count: Array.from(projects.values()).reduce((a, s) => a + s.length, 0),
          })),
        };
      });
  } catch (err) {
    console.error("Error loading completed internships:", err);
    return [];
  }
}

export default async function InternshipsPage({
  searchParams,
}: {
  searchParams: Promise<{ apply?: string }>;
}) {
  const { apply } = await searchParams;
  const internships = await loadInternships();
  const completed = await loadCompleted();

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      <SectionHero
        badge="Career & Placement"
        title="Internships"
        description="Hands-on internship placements for Jazeera University students and graduates. Browse open positions and apply in minutes."
        breadcrumbs={[
          { label: "Resources", href: "/training" },
          { label: "Internships" },
        ]}
      />

      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="mb-10 pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0B3B82] dark:text-sky-400">
              Open Internships
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Choose a position and apply, or send a general application below.
            </p>
          </div>
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> {internships.length} open{" "}
            {internships.length === 1 ? "position" : "positions"}
          </div>
        </div>

        {internships.length === 0 ? (
          <div className="py-14 text-center max-w-lg mx-auto">
            <span className="grid place-items-center w-16 h-16 mx-auto mb-5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-[#00A3E0]">
              <Briefcase className="w-7 h-7" />
            </span>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              No open internships right now
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
              New positions are added regularly. You can still send a general application below and
              we will contact you when something matches.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {internships.map((item) => {
              const reqs = (item.requirements || "")
                .split("\n")
                .map((r) => r.trim())
                .filter(Boolean);

              return (
                <article
                  key={item.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm hover:border-[#00A3E0]/60 hover:shadow-md transition-all"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                    <div className="max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#00A3E0] px-2.5 py-0.5 bg-sky-50 dark:bg-sky-950/60 rounded-full">
                          {item.mode}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {item.location}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {item.duration}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> Deadline: {item.deadline}
                        </span>
                      </div>

                      <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4" />
                        {item.organization}
                        {item.department ? ` • ${item.department}` : ""}
                      </p>

                      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                        {item.description}
                      </p>

                      {reqs.length > 0 && (
                        <div className="mt-4">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                            Requirements
                          </p>
                          <ul className="list-disc pl-5 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                            {reqs.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <Link
                      href={`/resources/internships?apply=${item.id}#apply`}
                      className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0075ff] hover:bg-[#0064dd] text-white text-sm font-bold shadow-md shadow-blue-500/20 transition-colors"
                    >
                      Apply Now <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {completed.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full">
          <div className="mb-8 pb-6 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-2xl font-bold text-[#0B3B82] dark:text-sky-400">Completed Programmes</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Internship programmes completed by JANIC student innovators, with the projects they built.
            </p>
          </div>

          <div className="space-y-8">
            {completed.map((c) => (
              <article
                key={c.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 px-2.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                  </span>
                  {(fmtDate(c.startDate) || fmtDate(c.endDate)) && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {[fmtDate(c.startDate), fmtDate(c.endDate)].filter(Boolean).join(" - ")}
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">• {c.organization}</span>
                </div>

                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{c.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                  {c.description}
                </p>

                <Link
                  href={`/resources/internships?apply=${c.id}#apply`}
                  className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0075ff] hover:bg-[#0064dd] text-white text-sm font-bold shadow-md shadow-blue-500/20 transition-colors"
                >
                  Apply Now <ArrowRight className="w-4 h-4" />
                </Link>

                <div className="mt-5 flex flex-wrap gap-3">
                  {[
                    { icon: Users, label: "Students", value: c.total },
                    { icon: Briefcase, label: "Projects", value: c.projectCount },
                    { icon: GraduationCap, label: "Categories", value: c.categories.length },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-[#0B3B82] dark:text-sky-300"
                    >
                      <s.icon className="w-4 h-4" />
                      <span className="text-lg font-extrabold">{s.value}</span>
                      <span className="text-xs font-semibold opacity-80">{s.label}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 space-y-3">
                  {c.categories.map((cat) => (
                    <details
                      key={cat.name}
                      className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
                        <span className="font-bold text-slate-900 dark:text-white">{cat.name}</span>
                        <span className="flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {cat.projects.length} {cat.projects.length === 1 ? "project" : "projects"} • {cat.count}{" "}
                          {cat.count === 1 ? "student" : "students"}
                          <span className="transition-transform group-open:rotate-90">›</span>
                        </span>
                      </summary>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-4 pb-4">
                        {cat.projects.map((pr) => (
                          <div
                            key={pr.title}
                            className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4"
                          >
                            <p className="text-sm font-bold text-[#0B3B82] dark:text-sky-400">{pr.title}</p>
                            <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                              {pr.students.map((n) => (
                                <li key={n}>{n}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </details>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section id="apply" className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 pb-20 w-full scroll-mt-24">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 shadow-sm">
          <h2 className="text-2xl font-bold text-[#0B3B82] dark:text-sky-400">
            Apply for an Internship
          </h2>
          <p className="mt-1 mb-6 text-sm text-slate-600 dark:text-slate-400">
            Fill in the form below. Fields marked * are required.
          </p>
          <InternshipApplicationForm
            key={apply || "general"}
            internships={[
              ...internships.map((i) => ({ id: i.id, title: i.title, organization: i.organization })),
              ...completed
                .filter((c) => !internships.some((i) => i.id === c.id))
                .map((c) => ({ id: c.id, title: c.title, organization: c.organization })),
            ]}
            defaultInternshipId={apply}
          />
        </div>
      </section>
    </div>
  );
}
