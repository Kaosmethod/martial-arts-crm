"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
const RANK_NAMES = [
  "white", "blue", "purple", "brown", "black",
  "yellow", "orange", "green", "red",
];

function containsRankName(text: string): boolean {
  const lower = text.toLowerCase();
  return RANK_NAMES.some((rank) => lower.includes(rank));
}

export async function triggerCampaignForPromotion(studentId: string, promotion: { rank: string; discipline: string }) {
  const session = await auth();
  if (!session?.user?.schoolId) return { triggered: 0 };

  const campaigns = await prisma.campaign.findMany({
    where: {
      schoolId: session.user.schoolId,
      status: "active",
    },
  });

  let triggered = 0;

  for (const campaign of campaigns) {
    const searchText = [campaign.subject, campaign.content].filter(Boolean).join(" ");
    const matchesRank = containsRankName(searchText) && (
      searchText.toLowerCase().includes(promotion.rank.toLowerCase()) ||
      searchText.toLowerCase().includes(promotion.discipline.toLowerCase())
    );

    if (!matchesRank) continue;

    await prisma.campaignLog.create({
      data: {
        campaignId: campaign.id,
        studentId,
        type: "triggered",
        metadata: JSON.stringify({
          rank: promotion.rank,
          discipline: promotion.discipline,
          trigger: "promotion",
        }),
      },
    });

    triggered++;
  }

  return { triggered };
}

export async function triggerCampaignForMissedBelt(studentId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return { triggered: 0 };

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: { beltHistory: { orderBy: { promotedAt: "desc" }, take: 1 } },
  });
  if (!student) return { triggered: 0 };

  const currentRank = student.beltHistory[0]?.rank;

  const campaigns = await prisma.campaign.findMany({
    where: {
      schoolId: session.user.schoolId,
      status: "active",
    },
  });

  let triggered = 0;

  for (const campaign of campaigns) {
    const searchText = [campaign.subject, campaign.content].filter(Boolean).join(" ").toLowerCase();
    const hasWinbackContext = searchText.includes("win") || searchText.includes("come back") ||
      searchText.includes("return") || searchText.includes("miss") || searchText.includes("rejoin");
    const matchesRank = currentRank ? searchText.includes(currentRank.toLowerCase()) : false;

    if (!hasWinbackContext && !matchesRank) continue;

    await prisma.campaignLog.create({
      data: {
        campaignId: campaign.id,
        studentId,
        type: "winback",
        metadata: JSON.stringify({
          rank: currentRank,
          trigger: "missed-belt",
        }),
      },
    });

    triggered++;
  }

  return { triggered };
}

export async function getCampaignAnalytics(campaignId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, schoolId: session.user.schoolId },
  });
  if (!campaign) throw new Error("Campaign not found");

  const logs = await prisma.campaignLog.groupBy({
    by: ["type"],
    where: { campaignId },
    _count: { id: true },
  });

  const analytics: Record<string, number> = {
    opened: 0,
    clicked: 0,
    converted: 0,
    triggered: 0,
    winback: 0,
  };

  for (const log of logs) {
    analytics[log.type] = log._count.id;
  }

  return {
    campaignId: campaign.id,
    campaignName: campaign.name,
    ...analytics,
    total: Object.values(analytics).reduce((a, b) => a + b, 0),
  };
}

export async function getBeltMilestoneCampaigns(schoolId: string) {
  const campaigns = await prisma.campaign.findMany({
    where: { schoolId },
    orderBy: { createdAt: "desc" },
  });

  return campaigns.filter((c) => {
    const searchText = [c.subject, c.content].filter(Boolean).join(" ");
    return containsRankName(searchText);
  });
}
