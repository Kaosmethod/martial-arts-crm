"use client";

import { useState, useEffect } from "react";
import {
  getBillingAgreements,
  createBillingAgreement,
  updateBillingAgreementStatus,
  getStudentsForBilling,
} from "@/lib/actions/payments";
import { getMembershipTypes } from "@/lib/actions/billing";
import { Plus, ToggleLeft, X } from "lucide-react";

const cycleLabels: Record<string, string> = {
  monthly: "Monthly",
  annual: "Annual",
  "per-visit": "Per Visit",
};

const statusStyles: Record<string, string> = {
  active: "bg-green-50 text-green-700",
  paused: "bg-yellow-50 text-yellow-700",
  cancelled: "bg-gray-50 text-gray-500",
};

export default function AgreementsPage() {
  const [agreements, setAgreements] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [membershipTypes, setMembershipTypes] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toggleId, setToggleId] = useState<string | null>(null);

  useEffect(() => {
    getBillingAgreements().then(setAgreements);
    getStudentsForBilling().then(setStudents);
    getMembershipTypes().then(setMembershipTypes);
  }, []);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    const form = new FormData(e.currentTarget);
    try {
      const agreement = await createBillingAgreement({
        studentId: form.get("studentId") as string,
        membershipTypeId: form.get("membershipTypeId") as string,
        billingDay: Number(form.get("billingDay")) || undefined,
        autoBill: form.get("autoBill") === "on",
      });
      setAgreements((prev) => [agreement, ...prev]);
      setShowModal(false);
    } catch {
      alert("Failed to create agreement");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(id: string, currentStatus: string) {
    const nextStatus = currentStatus === "active" ? "paused" : currentStatus === "paused" ? "cancelled" : "active";
    setToggleId(id);
    try {
      await updateBillingAgreementStatus(id, nextStatus);
      setAgreements((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a))
      );
    } catch {
      alert("Failed to update status");
    } finally {
      setToggleId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Billing Agreements</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage recurring billing agreements for students.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Plus className="h-4 w-4" /> New Agreement
        </button>
      </div>

      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        {agreements.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <ToggleLeft className="mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm text-gray-500">No billing agreements yet.</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Membership</th>
                <th className="px-6 py-3">Cycle</th>
                <th className="px-6 py-3">Billing Day</th>
                <th className="px-6 py-3">Auto-Bill</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {agreements.map((a) => (
                <tr key={a.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <span className="font-medium text-[#1a1a2e]">
                      {a.student.firstName} {a.student.lastName}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {a.membershipType.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {cycleLabels[a.membershipType.billingCycle] || a.membershipType.billingCycle}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {a.billingDay ? `Day ${a.billingDay}` : "—"}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      a.autoBill ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-500"
                    }`}>
                      {a.autoBill ? "Auto" : "Manual"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      statusStyles[a.status] || "bg-gray-50 text-gray-600"
                    }`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleToggleStatus(a.id, a.status)}
                      disabled={toggleId === a.id}
                      className="rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                    >
                      {toggleId === a.id ? "..." : a.status === "active" ? "Pause" : a.status === "paused" ? "Cancel" : "Reactivate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl border border-[#e2e8f0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-[#1a1a2e]">New Billing Agreement</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-5">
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
                <label className="block text-sm font-medium text-gray-700">Membership Type *</label>
                <select
                  name="membershipTypeId"
                  required
                  defaultValue=""
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                >
                  <option value="" disabled>Select a plan...</option>
                  {membershipTypes.map((mt) => (
                    <option key={mt.id} value={mt.id}>
                      {mt.name} — ${mt.price}/{mt.billingCycle === "monthly" ? "mo" : mt.billingCycle === "annual" ? "yr" : "visit"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Billing Day (1-31)</label>
                <input
                  name="billingDay"
                  type="number"
                  min={1}
                  max={31}
                  defaultValue="1"
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  name="autoBill"
                  type="checkbox"
                  defaultChecked
                  id="autoBill"
                  className="h-4 w-4 rounded border-[#e2e8f0] text-[#c53030] focus:ring-[#c53030]"
                />
                <label htmlFor="autoBill" className="text-sm font-medium text-gray-700">
                  Auto-bill each cycle
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Agreement"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-[#e2e8f0] px-6 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
