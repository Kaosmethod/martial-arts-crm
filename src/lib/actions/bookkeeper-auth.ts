"use server";

import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const createSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
});

export async function bookkeeperLogin(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const parsed = loginSchema.parse({ email, password });
  const bookkeeper = await prisma.bookkeeper.findUnique({
    where: { email: parsed.email },
  });

  if (!bookkeeper || !bookkeeper.isActive) {
    throw new Error("Invalid email or password");
  }

  const valid = await bcrypt.compare(parsed.password, bookkeeper.password);
  if (!valid) {
    throw new Error("Invalid email or password");
  }

  await prisma.bookkeeper.update({
    where: { id: bookkeeper.id },
    data: { lastLogin: new Date() },
  });

  const cookieStore = await cookies();
  cookieStore.set("bookkeeper_session", bookkeeper.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 1 week
  });

  redirect("/bookkeeper/dashboard");
}

export async function bookkeeperLogout() {
  const cookieStore = await cookies();
  cookieStore.delete("bookkeeper_session");
  redirect("/bookkeeper/login");
}

export async function getCurrentBookkeeper() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("bookkeeper_session")?.value;
  if (!sessionId) return null;

  return prisma.bookkeeper.findUnique({
    where: { id: sessionId, isActive: true },
    include: { school: { select: { id: true, name: true, slug: true, currency: true } } },
  });
}

export async function requireBookkeeper() {
  const bookkeeper = await getCurrentBookkeeper();
  if (!bookkeeper) redirect("/bookkeeper/login");
  return bookkeeper;
}

export async function createBookkeeper(data: { name: string; email: string; password: string; schoolId: string }) {
  const parsed = createSchema.parse(data);
  const hashed = await bcrypt.hash(parsed.password, 10);

  const bookkeeper = await prisma.bookkeeper.create({
    data: {
      name: parsed.name,
      email: parsed.email,
      password: hashed,
      schoolId: data.schoolId,
    },
  });

  return bookkeeper;
}
