import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/prisma";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().nullable().transform((v) => (v ? v : null));

const applicationSchema = z.object({
  internshipId: z.string().trim().optional().nullable().transform((v) => (v ? v : null)),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(190),
  phone: z.string().trim().min(5, "Valid phone number is required").max(40),
  university: z
    .string()
    .trim()
    .max(160)
    .optional()
    .nullable()
    .transform((v) => v || "Jazeera University"),
  department: optionalText(160),
  yearOfStudy: optionalText(60),
  skills: optionalText(1500),
  motivation: z
    .string()
    .trim()
    .min(20, "Please tell us why you want this internship (at least 20 characters)")
    .max(4000),
  cvUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine((v) => !v || /^https?:\/\//i.test(v), "CV link must start with http:// or https://")
    .transform((v) => (v ? v : null)),
  website: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = applicationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { website, ...data } = parsed.data;

    // Honeypot: bots fill the hidden field. Pretend success.
    if (website && website.trim()) {
      return NextResponse.json({ success: true, message: "Application received" });
    }

    if (data.internshipId) {
      const internship = await prisma.internship.findFirst({
        where: { id: data.internshipId, OR: [{ isActive: true }, { isCompleted: true }] },
        select: { id: true },
      });
      if (!internship) {
        return NextResponse.json(
          { success: false, error: "This internship is no longer open" },
          { status: 404 }
        );
      }
    }

    const email = data.email.toLowerCase();

    const duplicate = await prisma.internshipApplication.findFirst({
      where: { email, internshipId: data.internshipId },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json(
        { success: false, error: "You have already applied with this email" },
        { status: 409 }
      );
    }

    const application = await prisma.internshipApplication.create({
      data: { ...data, email },
    });

    return NextResponse.json({
      success: true,
      message: "Application received",
      applicationId: application.id,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
