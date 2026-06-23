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

const campaignSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["lifecycle", "nurture", "promotional"]),
  category: z.enum(["trial", "after-school", "summer-camp", "promotional", "lifecycle"]).optional(),
  channel: z.enum(["email", "sms", "both"]),
  subject: z.string().optional(),
  content: z.string().optional(),
  scheduledAt: z.string().optional(),
  segmentIds: z.array(z.string()).optional(),
});

export type CampaignFormData = z.infer<typeof campaignSchema>;

export async function createCampaign(data: CampaignFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = campaignSchema.parse(data);

  const campaign = await prisma.campaign.create({
    data: {
      schoolId: session.user.schoolId,
      name: parsed.name,
      type: parsed.type,
      category: parsed.category || null,
      channel: parsed.channel,
      subject: parsed.subject || null,
      content: parsed.content || null,
      scheduledAt: parsed.scheduledAt ? new Date(parsed.scheduledAt) : null,
      status: "draft",
      segments: parsed.segmentIds?.length
        ? { connect: parsed.segmentIds.map((id) => ({ id })) }
        : undefined,
    },
  });

  revalidatePath("/marketing");
  return campaign;
}

export async function getCampaign(id: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return null;

  return prisma.campaign.findFirst({
    where: { id, schoolId: session.user.schoolId },
    include: {
      segments: true,
      logs: {
        include: { student: { select: { id: true, firstName: true, lastName: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function sendCampaignNow(campaignId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const { sendCampaign } = await import("@/lib/notifications");
  await sendCampaign(campaignId);

  revalidatePath("/marketing");
  revalidatePath(`/marketing/campaigns/${campaignId}`);
}

export async function updateCampaign(id: string, data: Partial<CampaignFormData>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const campaign = await prisma.campaign.findFirst({
    where: { id, schoolId: session.user.schoolId },
  });
  if (!campaign) throw new Error("Not found");
  if (campaign.status !== "draft") throw new Error("Only draft campaigns can be edited");

  const parsed = campaignSchema.partial().parse(data);

  const updateData: Record<string, unknown> = {};
  if (parsed.name !== undefined) updateData.name = parsed.name;
  if (parsed.type !== undefined) updateData.type = parsed.type;
  if (parsed.category !== undefined) updateData.category = parsed.category || null;
  if (parsed.channel !== undefined) updateData.channel = parsed.channel;
  if (parsed.subject !== undefined) updateData.subject = parsed.subject || null;
  if (parsed.content !== undefined) updateData.content = parsed.content || null;
  if (parsed.scheduledAt !== undefined) updateData.scheduledAt = parsed.scheduledAt ? new Date(parsed.scheduledAt) : null;

  const updated = await prisma.campaign.update({
    where: { id },
    data: {
      ...updateData,
      segments: parsed.segmentIds !== undefined
        ? { set: parsed.segmentIds.map((sid) => ({ id: sid })) }
        : undefined,
    },
  });

  revalidatePath("/marketing");
  return updated;
}
