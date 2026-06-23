import Link from "next/link";
import { getCampaigns, getLeads, getReferrals, getSegments } from "@/lib/actions/marketing";
import { Plus, Megaphone, UserPlus, Gift, Target, Mail, Clock, CheckCircle, Globe } from "lucide-react";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-600",
  active: "bg-green-50 text-green-700",
  paused: "bg-amber-50 text-amber-700",
  completed: "bg-blue-50 text-blue-700",
};

const sourceIcons: Record<string, string> = {
  facebook: "FB",
  google: "G",
  referral: "R",
  "walk-in": "W",
};

export default async function MarketingPage() {
  const [campaigns, leads, referrals, segments] = await Promise.all([
    getCampaigns(),
    getLeads(),
    getReferrals(),
    getSegments(),
  ]);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const newLeadsThisMonth = leads.filter((l) => new Date(l.createdAt) >= startOfMonth).length;
  const referralConversions = referrals.filter((r) => r.status === "converted").length;
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Marketing</h1>
          <p className="mt-1 text-sm text-gray-500">
            {campaigns.length} campaigns · {leads.length} leads
          </p>
        </div>
        <Link
          href="/marketing/leads/new"
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Plus className="h-4 w-4" />
          Add Lead
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Active Campaigns</p>
            <div className="rounded-lg bg-red-50 p-2">
              <Megaphone className="h-4 w-4 text-[#c53030]" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">{activeCampaigns}</p>
          <p className="mt-1 text-xs text-gray-400">of {campaigns.length} total</p>
        </div>
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">New Leads (Month)</p>
            <div className="rounded-lg bg-blue-50 p-2">
              <UserPlus className="h-4 w-4 text-blue-600" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">{newLeadsThisMonth}</p>
          <p className="mt-1 text-xs text-gray-400">{leads.length} total leads</p>
        </div>
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Referral Conversions</p>
            <div className="rounded-lg bg-green-50 p-2">
              <Gift className="h-4 w-4 text-green-600" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">{referralConversions}</p>
          <p className="mt-1 text-xs text-gray-400">{referrals.length} total referrals</p>
        </div>
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Segments</p>
            <div className="rounded-lg bg-purple-50 p-2">
              <Target className="h-4 w-4 text-purple-600" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">{segments.length}</p>
          <p className="mt-1 text-xs text-gray-400">Dynamic audiences</p>
        </div>
      </div>

      {/* Campaigns */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <Mail className="h-5 w-5 text-[#c53030]" /> Campaigns
          </h2>
          <div className="flex items-center gap-2">
            <Link
              href="/marketing/campaigns/new"
              className="flex items-center gap-1.5 rounded-lg bg-[#c53030] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#9b2c2c]"
            >
              <Plus className="h-3.5 w-3.5" /> New Campaign
            </Link>
            <Link
              href="/marketing/lead-capture"
              className="flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50"
            >
              <Globe className="h-3.5 w-3.5" /> Lead Capture
            </Link>
          </div>
        </div>
        {campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Megaphone className="mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm font-medium text-gray-500">No campaigns yet</p>
            <p className="text-xs text-gray-400">Create your first marketing campaign.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#e2e8f0]">
            {campaigns.map((campaign) => (
              <Link
                key={campaign.id}
                href={`/marketing/campaigns/${campaign.id}`}
                className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-gray-50"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-[#1a1a2e]">{campaign.name}</h3>
                    {campaign.category && (
                      <span className="inline-flex items-center rounded-full bg-purple-50 px-2 py-0.5 text-xs font-medium capitalize text-purple-700">
                        {campaign.category.replace("-", " ")}
                      </span>
                    )}
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[campaign.status] || "bg-gray-100 text-gray-600"}`}>
                      {campaign.status}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-gray-500">
                    <span className="capitalize">{campaign.type}</span>
                    <span>·</span>
                    <span className="uppercase">{campaign.channel}</span>
                    {campaign.segments.length > 0 && (
                      <>
                        <span>·</span>
                        <span>{campaign.segments.length} segment{campaign.segments.length !== 1 ? "s" : ""}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  {campaign.scheduledAt && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(campaign.scheduledAt).toLocaleDateString()}
                    </span>
                  )}
                  {campaign.status === "completed" && campaign.sentAt && (
                    <span className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Sent {new Date(campaign.sentAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Leads & Referrals Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Leads */}
        <div className="rounded-xl border border-[#e2e8f0] bg-white">
          <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
              <UserPlus className="h-5 w-5 text-[#c53030]" /> Recent Leads
            </h2>
            <Link href="/marketing/leads" className="text-xs font-medium text-[#c53030] hover:underline">
              View all
            </Link>
          </div>
          {leads.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <UserPlus className="mb-3 h-10 w-10 text-gray-300" />
              <p className="text-sm font-medium text-gray-500">No leads yet</p>
            </div>
          ) : (
            <div className="divide-y divide-[#e2e8f0]">
              {leads.slice(0, 5).map((lead) => (
                <div key={lead.id} className="flex items-center justify-between px-6 py-3">
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">{lead.firstName} {lead.lastName}</p>
                    <p className="text-xs text-gray-500">{lead.email || lead.phone || "—"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {lead.source && (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gray-100 text-[10px] font-bold text-gray-500">
                        {sourceIcons[lead.source] || lead.source.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize text-gray-600">
                      {lead.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Referrals */}
        <div className="rounded-xl border border-[#e2e8f0] bg-white">
          <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
              <Gift className="h-5 w-5 text-[#c53030]" /> Referrals
            </h2>
          </div>
          {referrals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Gift className="mb-3 h-10 w-10 text-gray-300" />
              <p className="text-sm font-medium text-gray-500">No referrals yet</p>
            </div>
          ) : (
            <div className="divide-y divide-[#e2e8f0]">
              {referrals.slice(0, 5).map((referral) => (
                <div key={referral.id} className="flex items-center justify-between px-6 py-3">
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">
                      {referral.referrer.firstName} {referral.referrer.lastName}
                    </p>
                    <p className="text-xs text-gray-500">Code: {referral.code}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                      referral.status === "converted"
                        ? "bg-green-50 text-green-700"
                        : referral.status === "rewarded"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-amber-50 text-amber-700"
                    }`}>
                      {referral.status}
                    </span>
                    {referral.rewardGiven && (
                      <span className="text-xs text-gray-400">Rewarded</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
