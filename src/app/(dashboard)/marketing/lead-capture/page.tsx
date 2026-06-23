"use client";

import { useState, useEffect } from "react";
import {
  getLeadCaptureForm,
  upsertLeadCaptureForm,
  getCampaignsByCategory,
} from "@/lib/actions/lead-capture";
import { toast } from "sonner";

const FIELD_OPTIONS = [
  { value: "firstName", label: "First Name" },
  { value: "lastName", label: "Last Name" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
];

export default function LeadCapturePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [campaigns, setCampaigns] = useState<{ id: string; name: string }[]>(
    []
  );
  const [form, setForm] = useState({
    title: "Start Your Free Trial",
    description: "",
    buttonText: "Sign Up Free",
    fields: ["firstName", "lastName", "email", "phone"] as string[],
    redirectUrl: "",
    campaignId: "",
    isActive: true,
  });

  useEffect(() => {
    async function load() {
      const [existing, camps] = await Promise.all([
        getLeadCaptureForm(),
        getCampaignsByCategory("trial"),
      ]);
      if (existing) {
        setForm({
          title: existing.title,
          description: existing.description || "",
          buttonText: existing.buttonText,
          fields: JSON.parse(existing.fields),
          redirectUrl: existing.redirectUrl || "",
          campaignId: existing.campaignId || "",
          isActive: existing.isActive,
        });
      }
      setCampaigns(camps);
      setLoading(false);
    }
    load();
  }, []);

  function toggleField(value: string) {
    setForm((prev) => ({
      ...prev,
      fields: prev.fields.includes(value)
        ? prev.fields.filter((f) => f !== value)
        : [...prev.fields, value],
    }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await upsertLeadCaptureForm({
        title: form.title,
        description: form.description || undefined,
        buttonText: form.buttonText,
        fields: JSON.stringify(form.fields),
        redirectUrl: form.redirectUrl || undefined,
        campaignId: form.campaignId || undefined,
        isActive: form.isActive,
      });
      toast.success("Lead capture widget saved");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="text-sm text-gray-500">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">
          Lead Capture Widget
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Configure the embeddable signup form for your school website
        </p>
      </div>

      <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-[#1a1a2e]">
              Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#e2e8f0] px-3 py-2.5 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1a1a2e]">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={3}
              className="mt-1 w-full rounded-lg border border-[#e2e8f0] px-3 py-2.5 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1a1a2e]">
              Button Text
            </label>
            <input
              type="text"
              value={form.buttonText}
              onChange={(e) =>
                setForm({ ...form, buttonText: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#e2e8f0] px-3 py-2.5 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#1a1a2e]">
              Fields
            </label>
            <div className="flex flex-wrap gap-4">
              {FIELD_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={form.fields.includes(opt.value)}
                    onChange={() => toggleField(opt.value)}
                    className="rounded border-[#e2e8f0] text-[#c53030] focus:ring-[#c53030]"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1a1a2e]">
              Redirect URL (optional)
            </label>
            <input
              type="url"
              value={form.redirectUrl}
              onChange={(e) =>
                setForm({ ...form, redirectUrl: e.target.value })
              }
              placeholder="https://"
              className="mt-1 w-full rounded-lg border border-[#e2e8f0] px-3 py-2.5 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1a1a2e]">
              Campaign
            </label>
            <select
              value={form.campaignId}
              onChange={(e) =>
                setForm({ ...form, campaignId: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#e2e8f0] px-3 py-2.5 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            >
              <option value="">No campaign</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-[#1a1a2e]">Active</label>
            <button
              type="button"
              onClick={() =>
                setForm({ ...form, isActive: !form.isActive })
              }
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                form.isActive ? "bg-[#c53030]" : "bg-gray-300"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  form.isActive ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
        <h2 className="text-lg font-semibold text-[#1a1a2e]">Embed Code</h2>
        <p className="mt-1 text-sm text-gray-500">
          Copy this iframe code and paste it into your school website to display
          the signup form.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg bg-gray-50 p-4 text-sm text-[#1a1a2e]">
          {`<iframe src="https://[your-domain]/embed/[school-slug]" width="100%" height="600" frameborder="0"></iframe>`}
        </pre>
      </div>
    </div>
  );
}
