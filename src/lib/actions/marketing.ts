"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const leadSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  source: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

export type LeadFormData = z.infer<typeof leadSchema>;

export async function getCampaigns() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.campaign.findMany({
    where: { schoolId: session.user.schoolId },
    include: { segments: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getLeads() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.lead.findMany({
    where: { schoolId: session.user.schoolId },
    include: { student: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getReferrals() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.referral.findMany({
    where: { schoolId: session.user.schoolId },
    include: {
      referrer: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createLead(data: LeadFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = leadSchema.parse(data);

  const lead = await prisma.lead.create({
    data: {
      schoolId: session.user.schoolId,
      firstName: parsed.firstName,
      lastName: parsed.lastName,
      email: parsed.email || null,
      phone: parsed.phone || null,
      source: parsed.source || null,
      notes: parsed.notes || null,
    },
  });

  revalidatePath("/marketing/leads");
  revalidatePath("/marketing");
  return lead;
}

export async function getSegments() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.segment.findMany({
    where: { schoolId: session.user.schoolId },
    orderBy: { name: "asc" },
  });
}
