"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getLeadCaptureForm() {
  const session = await auth();
  if (!session?.user?.schoolId) return null;

  return prisma.leadCaptureForm.findUnique({
    where: { schoolId: session.user.schoolId },
    include: { campaign: { select: { id: true, name: true, category: true } } },
  });
}

export async function upsertLeadCaptureForm(data: {
  title: string;
  description?: string;
  buttonText: string;
  fields: string;
  redirectUrl?: string;
  campaignId?: string;
  isActive: boolean;
}) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const form = await prisma.leadCaptureForm.upsert({
    where: { schoolId: session.user.schoolId },
    update: data,
    create: { schoolId: session.user.schoolId, ...data },
  });

  revalidatePath("/marketing/lead-capture");
  return form;
}

export async function getWidgetData(schoolSlug: string) {
  const school = await prisma.school.findUnique({
    where: { slug: schoolSlug },
    include: {
      leadCaptureForm: {
        include: { campaign: { select: { id: true, name: true, category: true } } },
      },
      branding: true,
    },
  });

  if (!school?.leadCaptureForm?.isActive) return null;

  return {
    school: { name: school.name, slug: school.slug },
    form: school.leadCaptureForm,
    branding: school.branding,
  };
}

export async function submitLeadCapture(
  schoolSlug: string,
  data: Record<string, string>
) {
  const school = await prisma.school.findUnique({
    where: { slug: schoolSlug },
    include: {
      leadCaptureForm: {
        include: { campaign: { select: { id: true, category: true } } },
      },
    },
  });

  if (!school || !school.leadCaptureForm?.isActive) {
    return { error: "Form not available" };
  }

  // Create lead
  const lead = await prisma.lead.create({
    data: {
      schoolId: school.id,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      source: "widget",
      status: "new",
    },
  });

  // If linked to a trial campaign, create student with trial period
  if (school.leadCaptureForm.campaign?.category === "trial") {
    const trialSettings = school.leadCaptureForm.campaignId
      ? await prisma.campaignTrialSettings.findUnique({
          where: { campaignId: school.leadCaptureForm.campaignId },
        })
      : null;

    const trialDays = trialSettings?.trialDays ?? 30;
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + trialDays);

    await prisma.student.create({
      data: {
        schoolId: school.id,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        joinDate: new Date(),
        trialEndsAt: trialEnd,
      },
    });
  }

  return { success: true, leadId: lead.id };
}

export async function getCampaignsByCategory(category: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.campaign.findMany({
    where: { schoolId: session.user.schoolId, category },
    select: { id: true, name: true },
  });
}

export async function getTrialSettings(campaignId: string) {
  return prisma.campaignTrialSettings.findUnique({
    where: { campaignId },
    include: { membership: { select: { id: true, name: true, price: true } } },
  });
}

export async function upsertTrialSettings(data: {
  campaignId: string;
  trialDays: number;
  autoConvert: boolean;
  convertToMembershipTypeId?: string;
  maxStudents?: number;
}) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const settings = await prisma.campaignTrialSettings.upsert({
    where: { campaignId: data.campaignId },
    update: data,
    create: data,
  });

  revalidatePath("/marketing");
  return settings;
}

export async function autoConvertTrials() {
  const now = new Date();
  const expiredTrials = await prisma.student.findMany({
    where: {
      trialEndsAt: { lte: now },
      isActive: true,
    },
    include: { school: true },
  });

  let converted = 0;
  for (const student of expiredTrials) {
    // Find an active trial campaign with auto-convert
    const trialCampaign = await prisma.campaign.findFirst({
      where: { schoolId: student.schoolId, category: "trial" },
      include: { trialSettings: true },
    });

    if (trialCampaign?.trialSettings?.autoConvert && trialCampaign.trialSettings.convertToMembershipTypeId) {
      await prisma.studentMembership.create({
        data: {
          studentId: student.id,
          membershipTypeId: trialCampaign.trialSettings.convertToMembershipTypeId,
          startDate: now,
          status: "active",
        },
      });
      converted++;
    }

    // Clear trial expiry
    await prisma.student.update({
      where: { id: student.id },
      data: { trialEndsAt: null },
    });
  }

  return { converted };
}
