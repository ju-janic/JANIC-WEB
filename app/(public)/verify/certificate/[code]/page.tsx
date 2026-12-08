import React from "react";
import Link from "next/link";
import prisma from "@/lib/db/prisma";
import { CheckCircle2, XCircle, Download } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Verify Certificate | JANIC",
  robots: { index: false, follow: false },
};

const fmt = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const certificateCode = decodeURIComponent(code).trim().toUpperCase();

  const p = await prisma.internshipParticipant
    .findUnique({ where: { certificateCode }, include: { internship: true } })
    .catch(() => null);

  const valid = !!p && p.status === "ISSUED";

  return (
    <div className="min-h-[70vh] bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm text-center">
        {valid && p ? (
          <>
            <span className="grid place-items-center w-16 h-16 mx-auto mb-5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-8 h-8" />
            </span>
            <h1 className="text-2xl font-extrabold text-[#08245C] dark:text-white">Certificate verified</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              This certificate was issued by JANIC, Jazeera University.
            </p>

            <dl className="mt-6 text-left space-y-3 text-sm">
              {[
                ["Awarded to", p.fullName],
                ["Programme", p.internship.title],
                ["Project", p.projectTitle || "-"],
                ["Category", p.category || "-"],
                [
                  "Period",
                  p.internship.startDate && p.internship.endDate
                    ? `${fmt(new Date(p.internship.startDate))} - ${fmt(new Date(p.internship.endDate))}`
                    : "-",
                ],
                ["Date of issue", fmt(new Date(p.issuedAt))],
                ["Certificate No", p.certificateCode],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-2"
                >
                  <dt className="font-semibold text-slate-500 dark:text-slate-400">{k}</dt>
                  <dd className="text-right font-semibold text-slate-900 dark:text-slate-100">{v}</dd>
                </div>
              ))}
            </dl>

            <a
              href={`/api/certificates/${p.certificateCode}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0075ff] hover:bg-[#0064dd] text-white text-sm font-bold transition-colors"
            >
              <Download className="w-4 h-4" /> Download certificate (PDF)
            </a>
          </>
        ) : (
          <>
            <span className="grid place-items-center w-16 h-16 mx-auto mb-5 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400">
              <XCircle className="w-8 h-8" />
            </span>
            <h1 className="text-2xl font-extrabold text-[#08245C] dark:text-white">Certificate not found</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              We could not verify this certificate. It may be invalid or no longer active. Please check the
              certificate number or contact JANIC.
            </p>
            <Link
              href="/contact"
              className="mt-6 inline-flex px-6 py-3 rounded-full border border-slate-200 dark:border-slate-700 text-sm font-bold"
            >
              Contact JANIC
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
