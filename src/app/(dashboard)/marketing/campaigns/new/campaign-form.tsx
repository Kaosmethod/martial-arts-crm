"use client";

import { useRouter } from "next/navigation";
import { createCampaign, type CampaignFormData } from "@/lib/actions/marketing";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";

const TYPES = [
  { value: "lifecycle", label: "Lifecycle" },
  { value: "nurture", label: "Nurture" },
  { value: "promotional", label: "Promotional" },
];

const CATEGORIES = [
  { value: "", label: "No category" },
  { value: "trial", label: "Trial" },
  { value: "after-school", label: "After School" },
  { value: "summer-camp", label: "Summer Camp" },
  { value: "promotional", label: "Promotional" },
  { value: "lifecycle", label: "Lifecycle" },
];

const CHANNELS = [
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "both", label: "Both" },
];

export default function CampaignForm({ segments }: { segments: { id: string; name: string }[] }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [channel, setChannel] = useState("email");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    const form = new FormData(e.currentTarget);
    const segmentIds = segments
      .filter((s) => form.get(`segment-${s.id}`) === "on")
      .map((s) => s.id);

    const data: CampaignFormData = {
      name: form.get("name") as string,
      type: form.get("type") as CampaignFormData["type"],
      category: (form.get("category") as CampaignFormData["category"]) || undefined,
      channel: form.get("channel") as CampaignFormData["channel"],
      subject: (form.get("subject") as string) || undefined,
      content: (form.get("content") as string) || undefined,
      scheduledAt: (form.get("scheduledAt") as string) || undefined,
      segmentIds: segmentIds.length > 0 ? segmentIds : undefined,
    };

    try {
      const campaign = await createCampaign(data);
      router.push(`/marketing/campaigns/${campaign.id}`);
    } catch {
      alert("Failed to create campaign");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-4 flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#1a1a2e]"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">New Campaign</h1>
        <p className="mt-1 text-sm text-gray-500">Create a new marketing campaign.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-[#e2e8f0] bg-white p-8">
        <div>
          <label className="block text-sm font-medium text-gray-700">Name *</label>
          <input
            name="name"
            required
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Type *</label>
            <select
              name="type"
              required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Category</label>
            <select
              name="category"
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Channel *</label>
          <select
            name="channel"
            required
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          >
            {CHANNELS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        {(channel === "email" || channel === "both") && (
          <div>
            <label className="block text-sm font-medium text-gray-700">Subject</label>
            <input
              name="subject"
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700">Content</label>
          <textarea
            name="content"
            rows={5}
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Scheduled At (optional)</label>
          <input
            name="scheduledAt"
            type="datetime-local"
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          />
          <p className="mt-1 text-xs text-gray-400">Leave empty to send immediately.</p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">Audience (Segments)</label>
          {segments.length === 0 ? (
            <p className="text-sm text-gray-400">No segments available. Create segments first.</p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-[#e2e8f0] p-3">
              {segments.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name={`segment-${s.id}`}
                    className="rounded border-[#e2e8f0] text-[#c53030] focus:ring-[#c53030]"
                  />
                  {s.name}
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Create Campaign"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-[#e2e8f0] px-6 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
