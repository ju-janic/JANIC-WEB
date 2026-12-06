import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/admin-only";

const updateSchema = z.object({
  status: z.enum(["NEW", "SHORTLISTED", "ACCEPTED", "REJECTED"]).optional(),
  notes: z.string().max(4000).optional().nullable(),
});

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const { id } = await params;
    const parsed = updateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const application = await prisma.internshipApplication.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ success: true, application });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error updating application";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const { id } = await params;
    await prisma.internshipApplication.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error deleting application";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
