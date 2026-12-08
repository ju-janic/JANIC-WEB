import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { buildCertificatePdf } from "@/lib/certificates/generate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const certificateCode = decodeURIComponent(code).trim().toUpperCase();
    const participant = await prisma.internshipParticipant.findUnique({
      where: { certificateCode },
      include: { internship: true },
    });
    if (!participant || participant.status !== "ISSUED") {
      return NextResponse.json({ success: false, error: "Certificate not found" }, { status: 404 });
    }
    const project = participant.projectId
      ? await prisma.project.findUnique({ where: { id: participant.projectId }, select: { summary: true } })
      : null;
    const bytes = await buildCertificatePdf(participant, project?.summary);
    return new Response(bytes as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="JANIC-Certificate-${participant.certificateCode}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error generating certificate";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
