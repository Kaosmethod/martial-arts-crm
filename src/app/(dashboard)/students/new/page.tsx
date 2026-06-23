"use client";

import { useRouter } from "next/navigation";
import { createStudent, type StudentFormData } from "@/lib/actions/students";
import { useState } from "react";

export default function NewStudentPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const form = new FormData(e.currentTarget);
    const data: StudentFormData = {
      firstName: form.get("firstName") as string,
      lastName: form.get("lastName") as string,
      email: form.get("email") as string,
      phone: form.get("phone") as string,
      dateOfBirth: form.get("dateOfBirth") as string,
      emergencyContact: form.get("emergencyContact") as string,
      emergencyPhone: form.get("emergencyPhone") as string,
      medicalFlags: form.get("medicalFlags") as string,
      notes: form.get("notes") as string,
    };

    try {
      await createStudent(data);
      router.push("/students");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create student");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Add Student</h1>
        <p className="mt-1 text-sm text-gray-500">Enroll a new student in your school.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-[#e2e8f0] bg-white p-8">
        {error && (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}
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
            <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
            <input
              name="dateOfBirth"
              type="date"
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
          </div>
        </div>

        <div className="border-t border-[#e2e8f0] pt-6">
          <h3 className="text-sm font-semibold text-gray-700">Emergency Contact</h3>
          <div className="mt-3 grid gap-6 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Name</label>
              <input
                name="emergencyContact"
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Phone</label>
              <input
                name="emergencyPhone"
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Medical Flags</label>
          <input
            name="medicalFlags"
            placeholder="e.g., asthma, allergies, epilepsy"
            className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          />
          <p className="mt-1 text-xs text-gray-400">
            Visible to instructors at check-in. Separate with commas.
          </p>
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
            {saving ? "Saving..." : "Save Student"}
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
