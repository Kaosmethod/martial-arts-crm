"use client";

import { useRouter } from "next/navigation";
import { createInvoice } from "@/lib/actions/billing";
import { getStudents } from "@/lib/actions/students";
import { useState, useEffect } from "react";

type Student = { id: string; firstName: string; lastName: string };

export default function NewInvoicePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);

  useEffect(() => {
    getStudents().then(setStudents).catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    const form = new FormData(e.currentTarget);

    try {
      await createInvoice(
        form.get("studentId") as string,
        Number(form.get("amount")),
        form.get("description") as string,
        form.get("dueDate") as string
      );
      router.push("/billing");
    } catch {
      alert("Failed to create invoice");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">New Invoice</h1>
        <p className="mt-1 text-sm text-gray-500">Create an invoice for a student.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-[#e2e8f0] bg-white p-8">
        <div>
          <label className="block text-sm font-medium text-gray-700">Student *</label>
          <select
            name="studentId"
            required
            defaultValue=""
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          >
            <option value="" disabled>Select a student...</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.firstName} {s.lastName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Amount *</label>
          <div className="relative mt-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">$</span>
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0"
              required
              className="block w-full rounded-lg border border-[#e2e8f0] pl-8 pr-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Description *</label>
          <input
            name="description"
            required
            placeholder="e.g., Monthly tuition - June 2026"
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Due Date *</label>
          <input
            name="dueDate"
            type="date"
            required
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create Invoice"}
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
