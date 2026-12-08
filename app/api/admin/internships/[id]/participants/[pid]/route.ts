import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/admin-only";

const schema = z.object({
  fullName: z.string().trim().min(2).max(160).optional(),
  status: z.enum(["ISSUED", "REVOKED"]).optional(),
});

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; pid: string }> }
) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const { id, pid } = await params;
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid input" }, { status: 400 });
    }
    const existing = await prisma.internshipParticipant.findFirst({ where: { id: pid, internshipId: id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Participant not found" }, { status: 404 });
    }
    const participant = await prisma.internshipParticipant.update({ where: { id: pid }, data: parsed.data });
    return NextResponse.json({ success: true, participant });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error updating participant";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; pid: string }> }
) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const { id, pid } = await params;
    await prisma.internshipParticipant.deleteMany({ where: { id: pid, internshipId: id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error deleting participant";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
