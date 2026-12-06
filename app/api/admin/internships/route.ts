import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/admin-only";

export const internshipFields = {
  title: z.string().trim().min(3, "Title is required").max(160),
  organization: z.string().trim().min(2, "Organization is required").max(160),
  location: z.string().trim().min(2, "Location is required").max(120),
  mode: z.string().trim().min(2).max(40),
  duration: z.string().trim().min(1, "Duration is required").max(80),
  deadline: z.string().trim().min(1, "Deadline is required").max(80),
  department: z.string().trim().max(160).optional().nullable().transform((v) => (v ? v : null)),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  requirements: z.string().trim().optional().nullable().transform((v) => (v ? v : null)),
  isActive: z.boolean().optional(),
  order: z.number().int().optional(),
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const parsed = z.object(internshipFields).safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const slug = `${slugify(parsed.data.title) || "internship"}-${Date.now().toString(36).slice(-4)}`;
    const internship = await prisma.internship.create({ data: { ...parsed.data, slug } });

    revalidatePath("/resources/internships");
    return NextResponse.json({ success: true, internship });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error creating internship";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
