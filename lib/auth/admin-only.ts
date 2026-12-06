import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/jwt";
import { Role } from "@prisma/client";

export async function requireAdminApi() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ success: false, error: "UNAUTHORIZED" }, { status: 401 }) };
  }
  if (user.role !== Role.ADMIN) {
    return { error: NextResponse.json({ success: false, error: "FORBIDDEN" }, { status: 403 }) };
  }
  return { user };
}
