"use client";

import { useState, useEffect } from "react";
import { getJournalEntries, createJournalEntry, getChartOfAccounts } from "@/lib/actions/bookkeeping";
import { ChevronDown, ChevronRight, Plus, X } from "lucide-react";

type Account = { id: string; accountNumber: string | null; name: string; type: string };
type Line = { accountId: string; amount: number; type: "debit" | "credit"; description?: string };

function fmt(n: number) {
  return n.toFixed(2);
}

export default function JournalPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [showModal, setShowModal] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [saving, setSaving] = useState(false);

  // form state
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<Line[]>([{ accountId: "", amount: 0, type: "debit" }]);

  const pageSize = 50;

  useEffect(() => {
    getJournalEntries(page, pageSize).then((r) => {
      setEntries(r.entries);
      setTotal(r.total);
    });
    getChartOfAccounts().then(setAccounts);
  }, [page]);

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function addLine() {
    setLines((prev) => [...prev, { accountId: "", amount: 0, type: "debit" }]);
  }

  function removeLine(idx: number) {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateLine(idx: number, field: keyof Line, value: string | number) {
    setLines((prev) => {
      const next = [...prev];
      (next[idx] as any)[field] = value;
      return next;
    });
  }

  const debitTotal = lines.filter((l) => l.type === "debit").reduce((s, l) => s + l.amount, 0);
  const creditTotal = lines.filter((l) => l.type === "credit").reduce((s, l) => s + l.amount, 0);
  const balanced = Math.abs(debitTotal - creditTotal) < 0.001;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!balanced) return;
    setSaving(true);
    try {
      await createJournalEntry({
        entryDate,
        description,
        lines: lines.map((l) => ({
          accountId: l.accountId,
          amount: l.amount,
          type: l.type,
          description: l.description,
        })),
      });
      setShowModal(false);
      setEntryDate(new Date().toISOString().slice(0, 10));
      setDescription("");
      setLines([{ accountId: "", amount: 0, type: "debit" }]);
      const r = await getJournalEntries(0, pageSize);
      setEntries(r.entries);
      setTotal(r.total);
      setPage(0);
    } catch {
      alert("Failed to create journal entry");
    } finally {
      setSaving(false);
    }
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Journal Entries</h1>
          <p className="mt-1 text-sm text-gray-500">{total} entries</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Plus className="h-4 w-4" /> New Entry
        </button>
      </div>

      {/* Entries List */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white divide-y divide-[#e2e8f0]">
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-gray-500">No journal entries yet.</p>
          </div>
        ) : (
          entries.map((entry) => (
            <div key={entry.id}>
              <button
                onClick={() => toggle(entry.id)}
                className="flex w-full items-center gap-3 px-6 py-4 text-left transition-colors hover:bg-gray-50"
              >
                {expanded.has(entry.id) ? (
                  <ChevronDown className="h-4 w-4 text-gray-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                )}
                <span className="min-w-[100px] text-sm text-gray-500">
                  {new Date(entry.entryDate).toLocaleDateString()}
                </span>
                <span className="flex-1 text-sm font-medium text-[#1a1a2e]">{entry.description}</span>
                <span className="text-xs text-gray-400">
                  {entry.lines.length} lines
                </span>
              </button>
              {expanded.has(entry.id) && (
                <div className="border-t border-[#e2e8f0] bg-gray-50/50 px-6 py-3">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        <th className="pb-2 pr-4">Account</th>
                        <th className="pb-2 pr-4">Description</th>
                        <th className="pb-2 pr-4 text-right">Debit</th>
                        <th className="pb-2 text-right">Credit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {entry.lines.map((line: any) => (
                        <tr key={line.id}>
                          <td className="py-2 pr-4 font-medium text-[#1a1a2e]">
                            {line.account.name}
                            {line.account.accountNumber && (
                              <span className="ml-1 text-xs text-gray-400">({line.account.accountNumber})</span>
                            )}
                          </td>
                          <td className="py-2 pr-4 text-gray-500">{line.description || "—"}</td>
                          <td className="py-2 pr-4 text-right text-gray-700">
                            {line.type === "debit" ? `$${fmt(line.amount)}` : "—"}
                          </td>
                          <td className="py-2 text-right text-gray-700">
                            {line.type === "credit" ? `$${fmt(line.amount)}` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* New Entry Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-2xl rounded-xl border border-[#e2e8f0] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
              <h2 className="text-lg font-semibold text-[#1a1a2e]">New Journal Entry</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date *</label>
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Description *</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  placeholder="Brief description of the transaction"
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                />
              </div>

              {/* Lines */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">Entries</label>
                  <button
                    type="button"
                    onClick={addLine}
                    className="text-xs font-medium text-[#c53030] hover:text-[#9b2c2c]"
                  >
                    + Add Line
                  </button>
                </div>
                <div className="space-y-2">
                  {lines.map((line, idx) => (
                    <div key={idx} className="flex items-start gap-2 rounded-lg border border-[#e2e8f0] p-3">
                      <div className="flex-1">
                        <select
                          value={line.accountId}
                          onChange={(e) => updateLine(idx, "accountId", e.target.value)}
                          required
                          className="block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                        >
                          <option value="">Select account...</option>
                          {accounts.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} {a.accountNumber ? `(${a.accountNumber})` : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-28">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={line.amount || ""}
                          onChange={(e) => updateLine(idx, "amount", parseFloat(e.target.value) || 0)}
                          required
                          placeholder="0.00"
                          className="block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                        />
                      </div>
                      <div className="w-24">
                        <select
                          value={line.type}
                          onChange={(e) => updateLine(idx, "type", e.target.value)}
                          className="block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                        >
                          <option value="debit">Debit</option>
                          <option value="credit">Credit</option>
                        </select>
                      </div>
                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          className="mt-1 text-gray-400 hover:text-red-500"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Balance check */}
              <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-2 text-sm">
                <span className="text-gray-600">
                  Debits: <strong className="text-[#1a1a2e]">${fmt(debitTotal)}</strong>
                </span>
                <span className="text-gray-600">
                  Credits: <strong className="text-[#1a1a2e]">${fmt(creditTotal)}</strong>
                </span>
                <span className={balanced ? "text-green-600" : "text-[#c53030]"}>
                  {balanced ? "Balanced" : `Off by $${Math.abs(debitTotal - creditTotal).toFixed(2)}`}
                </span>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving || !balanced}
                  className="rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
                >
                  {saving ? "Posting..." : "Post Entry"}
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
