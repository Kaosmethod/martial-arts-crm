"use client";

import { useState, useEffect } from "react";
import { getChartOfAccounts, createAccount } from "@/lib/actions/bookkeeping";
import { Plus, X } from "lucide-react";

type Account = {
  id: string;
  accountNumber: string | null;
  name: string;
  type: string;
  subtype: string | null;
};

const typeLabels: Record<string, string> = {
  asset: "Assets",
  liability: "Liabilities",
  equity: "Equity",
  revenue: "Revenue",
  expense: "Expenses",
};

const typeOrder = ["asset", "liability", "equity", "revenue", "expense"];

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ accountNumber: "", name: "", type: "asset", subtype: "" });

  useEffect(() => {
    getChartOfAccounts().then(setAccounts);
  }, []);

  function grouped() {
    const map: Record<string, Account[]> = {};
    for (const a of accounts) {
      if (!map[a.type]) map[a.type] = [];
      map[a.type].push(a);
    }
    return typeOrder.filter((t) => map[t]).map((t) => ({ type: t, label: typeLabels[t], accounts: map[t] }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createAccount({
        accountNumber: form.accountNumber || undefined,
        name: form.name,
        type: form.type as any,
        subtype: form.subtype || undefined,
      });
      setShowModal(false);
      setForm({ accountNumber: "", name: "", type: "asset", subtype: "" });
      setAccounts(await getChartOfAccounts());
    } catch {
      alert("Failed to create account");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Chart of Accounts</h1>
          <p className="mt-1 text-sm text-gray-500">{accounts.length} accounts</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Plus className="h-4 w-4" /> New Account
        </button>
      </div>

      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        {accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-gray-500">No accounts created yet.</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3">Account #</th>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Subtype</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {grouped().map((group) => (
                <>
                  <tr key={group.type} className="bg-gray-50/50">
                    <td colSpan={4} className="px-6 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      {group.label}
                    </td>
                  </tr>
                  {group.accounts.map((acct) => (
                    <tr key={acct.id} className="transition-colors hover:bg-gray-50">
                      <td className="px-6 py-3 text-sm text-gray-500">{acct.accountNumber || "—"}</td>
                      <td className="px-6 py-3 text-sm font-medium text-[#1a1a2e]">{acct.name}</td>
                      <td className="px-6 py-3 text-sm capitalize text-gray-600">{acct.type}</td>
                      <td className="px-6 py-3 text-sm text-gray-500">{acct.subtype || "—"}</td>
                    </tr>
                  ))}
                </>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* New Account Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-xl border border-[#e2e8f0] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
              <h2 className="text-lg font-semibold text-[#1a1a2e]">New Account</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Account Number</label>
                <input
                  value={form.accountNumber}
                  onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))}
                  placeholder="e.g., 1010"
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  placeholder="Account name"
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Type *</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                >
                  {typeOrder.map((t) => (
                    <option key={t} value={t}>
                      {typeLabels[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Subtype</label>
                <input
                  value={form.subtype}
                  onChange={(e) => setForm((f) => ({ ...f, subtype: e.target.value }))}
                  placeholder="e.g., Current Asset"
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Account"}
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
