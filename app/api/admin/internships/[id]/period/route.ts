import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/admin-only";

const schema = z.object({
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  isCompleted: z.boolean().optional(),
});

const toDate = (v?: string | null) => (v ? new Date(`${v}T00:00:00.000Z`) : null);

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const { id } = await params;
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid input" }, { status: 400 });
    }

    const data: { startDate?: Date | null; endDate?: Date | null; isCompleted?: boolean } = {};
    if (parsed.data.startDate !== undefined) data.startDate = toDate(parsed.data.startDate);
    if (parsed.data.endDate !== undefined) data.endDate = toDate(parsed.data.endDate);
    if (parsed.data.isCompleted !== undefined) data.isCompleted = parsed.data.isCompleted;
    for (const d of [data.startDate, data.endDate]) {
      if (d && isNaN(d.getTime())) {
        return NextResponse.json({ success: false, error: "Invalid date" }, { status: 400 });
      }
    }
    if (data.startDate && data.endDate && data.endDate < data.startDate) {
      return NextResponse.json({ success: false, error: "End date must be after start date" }, { status: 400 });
    }

    await prisma.internship.update({ where: { id }, data });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error saving period";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
