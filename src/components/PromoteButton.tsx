"use client";

import { useState } from "react";
import { promoteStudent } from "@/lib/actions/students";
import { useRouter } from "next/navigation";
import { Award } from "lucide-react";

type Belt = { name: string; color: string; sortOrder: number };
type Props = { studentId: string; belts: Belt[]; disciplines: string[] };

export function PromoteButton({ studentId, belts, disciplines }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [discipline, setDiscipline] = useState(disciplines[0] || "");
  const [rank, setRank] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!discipline || !rank) return;
    setSaving(true);
    setError("");
    try {
      await promoteStudent(studentId, discipline, rank);
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to promote");
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#c53030] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#9b2c2c]"
      >
        <Award className="h-3.5 w-3.5" /> Promote
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-[#1a1a2e]">Record Promotion</h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
              <div>
                <label className="block text-sm font-medium text-gray-700">Discipline</label>
                <select
                  value={discipline}
                  onChange={(e) => { setDiscipline(e.target.value); setRank(""); }}
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                >
                  {disciplines.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">New Rank</label>
                <select
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  required
                  className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
                >
                  <option value="">Select rank...</option>
                  {belts
                    .filter((b) => b.sortOrder > 0)
                    .map((b) => (
                      <option key={b.name} value={b.name.toLowerCase()}>
                        {b.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
                >
                  {saving ? "Promoting..." : "Promote"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
