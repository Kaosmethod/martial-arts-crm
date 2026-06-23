import Link from "next/link";
import { notFound } from "next/navigation";
import { getCampaign } from "@/lib/actions/marketing";
import { ArrowLeft, Send, Mail, Clock, CheckCircle, Target } from "lucide-react";
import SendButton from "./send-button";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-600",
  active: "bg-green-50 text-green-700",
  paused: "bg-amber-50 text-amber-700",
  completed: "bg-blue-50 text-blue-700",
};

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const campaign = await getCampaign(id);
  if (!campaign) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/marketing"
          className="mb-4 flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#1a1a2e]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Marketing
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-[#1a1a2e]">{campaign.name}</h1>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[campaign.status] || "bg-gray-100 text-gray-600"}`}>
                {campaign.status}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
              <span className="capitalize">{campaign.type}</span>
              <span>·</span>
              <span className="uppercase">{campaign.channel}</span>
              {campaign.category && (
                <>
                  <span>·</span>
                  <span className="capitalize">{campaign.category.replace("-", " ")}</span>
                </>
              )}
              <span>·</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                Created {new Date(campaign.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
          {campaign.status === "draft" && (
            <SendButton campaignId={campaign.id} />
          )}
        </div>
      </div>

      {/* Content */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
        <h2 className="mb-3 text-lg font-semibold text-[#1a1a2e]">Content</h2>
        {campaign.subject && (
          <p className="mb-2 text-sm font-medium text-gray-700">
            Subject: {campaign.subject}
          </p>
        )}
        <div className="rounded-lg bg-gray-50 p-4 text-sm text-[#1a1a2e] whitespace-pre-wrap">
          {campaign.content || "No content"}
        </div>
        {campaign.scheduledAt && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-500">
            <Clock className="h-4 w-4" />
            Scheduled for {new Date(campaign.scheduledAt).toLocaleString()}
          </p>
        )}
        {campaign.sentAt && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-500">
            <CheckCircle className="h-4 w-4 text-green-600" />
            Sent {new Date(campaign.sentAt).toLocaleString()}
          </p>
        )}
      </div>

      {/* Segments */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
          <Target className="h-5 w-5 text-[#c53030]" /> Segments
        </h2>
        {campaign.segments.length === 0 ? (
          <p className="text-sm text-gray-400">No segments targeted.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {campaign.segments.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700"
              >
                {s.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Logs */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        <div className="border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <Mail className="h-5 w-5 text-[#c53030]" /> Campaign Logs
          </h2>
        </div>
        {campaign.logs.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-gray-400">No logs yet.</div>
        ) : (
          <div className="divide-y divide-[#e2e8f0]">
            {campaign.logs.map((log) => (
              <div key={log.id} className="flex items-center justify-between px-6 py-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium capitalize text-gray-600">
                    {log.type}
                  </span>
                  <span className="text-sm text-[#1a1a2e]">
                    {log.student
                      ? `${log.student.firstName} ${log.student.lastName}`
                      : "—"}
                  </span>
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
