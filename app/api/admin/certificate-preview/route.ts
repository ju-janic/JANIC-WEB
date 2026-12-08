import { requireAdminApi } from "@/lib/auth/admin-only";
import { buildCertificatePdf, type ParticipantWithInternship } from "@/lib/certificates/generate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdminApi();
  if ("error" in guard) return guard.error;

  const sample = {
    id: "sample",
    internshipId: "sample",
    projectMemberId: null,
    projectId: null,
    fullName: "Ali Osman Abdi",
    role: null,
    projectTitle: "Smart Cleaning Robot",
    category: "IoT & Automation",
    certificateCode: "JANIC-INT26-0001-SAMPLE",
    status: "ISSUED",
    issuedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    internship: {
      id: "sample",
      title: "JANIC Student Innovation Internship 2026",
      startDate: new Date("2026-09-01T00:00:00Z"),
      endDate: new Date("2026-11-30T00:00:00Z"),
    },
  } as unknown as ParticipantWithInternship;

  const bytes = await buildCertificatePdf(
    sample,
    "An autonomous floor-cleaning robot that detects obstacles and cleans classrooms and offices without human supervision, built by students with Arduino sensors and motors."
  );
  return new Response(bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="certificate-preview.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
