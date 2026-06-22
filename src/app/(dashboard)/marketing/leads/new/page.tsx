"use client";

import { useRouter } from "next/navigation";
import { createLead, type LeadFormData } from "@/lib/actions/marketing";
import { useState } from "react";

const SOURCES = [
  { value: "", label: "Select source" },
  { value: "facebook", label: "Facebook" },
  { value: "google", label: "Google" },
  { value: "referral", label: "Referral" },
  { value: "walk-in", label: "Walk-In" },
  { value: "other", label: "Other" },
];

export default function NewLeadPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    const form = new FormData(e.currentTarget);
    const data: LeadFormData = {
      firstName: form.get("firstName") as string,
      lastName: form.get("lastName") as string,
      email: form.get("email") as string,
      phone: form.get("phone") as string,
      source: form.get("source") as string,
      notes: form.get("notes") as string,
    };

    try {
      await createLead(data);
      router.push("/marketing/leads");
    } catch {
      alert("Failed to create lead");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Add Lead</h1>
        <p className="mt-1 text-sm text-gray-500">Add a new lead to your pipeline.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-[#e2e8f0] bg-white p-8">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">First Name *</label>
            <input
              name="firstName"
              required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Last Name *</label>
            <input
              name="lastName"
              required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              name="email"
              type="email"
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <input
              name="phone"
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Source</label>
            <select
              name="source"
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            >
              {SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Notes</label>
          <textarea
            name="notes"
            rows={3}
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Lead"}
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
