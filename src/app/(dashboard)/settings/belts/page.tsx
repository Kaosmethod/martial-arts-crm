"use client";

import { useState, useEffect } from "react";
import { getSchoolBelts, upsertBelt, deleteBelt } from "@/lib/actions/belts";
import { Plus, X, Pencil, Trash2, GripVertical } from "lucide-react";

type Belt = Awaited<ReturnType<typeof getSchoolBelts>>[number];

const DISCIPLINES = [
  { value: "general", label: "General (all disciplines)" },
  { value: "bjj", label: "BJJ" },
  { value: "muay-thai", label: "Muay Thai" },
  { value: "karate", label: "Karate" },
  { value: "tkd", label: "TKD" },
  { value: "judo", label: "Judo" },
];

export default function BeltSettingsPage() {
  const [belts, setBelts] = useState<Belt[]>([]);
  const [loading, setLoading] = useState(true);
  const [discipline, setDiscipline] = useState("general");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Belt | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#ffffff");
  const [sortOrder, setSortOrder] = useState("0");
  const [beltDiscipline, setBeltDiscipline] = useState("general");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    const b = await getSchoolBelts(discipline);
    setBelts(b);
    setLoading(false);
  }

  useEffect(() => { load(); }, [discipline]);

  function openNew() {
    setEditing(null);
    setName("");
    setColor("#ffffff");
    setSortOrder(String(belts.length));
    setBeltDiscipline(discipline);
    setShowModal(true);
    setError("");
  }

  function openEdit(b: Belt) {
    setEditing(b);
    setName(b.name);
    setColor(b.color);
    setSortOrder(String(b.sortOrder));
    setBeltDiscipline(b.discipline);
    setShowModal(true);
    setError("");
  }

  async function handleSave() {
    setError("");
    if (!name.trim()) { setError("Name is required"); return; }
    setSaving(true);
    try {
      await upsertBelt(editing?.id || null, { name: name.trim(), discipline: beltDiscipline, color, sortOrder: Number(sortOrder) });
      setShowModal(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this belt? Curriculum items linked to it by name will remain.")) return;
    await deleteBelt(id);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <select
            value={discipline}
            onChange={(e) => setDiscipline(e.target.value)}
            className="rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm outline-none focus:border-[#c53030]"
          >
            {DISCIPLINES.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
          <p className="text-sm text-gray-500">{belts.length} belt{belts.length !== 1 ? "s" : ""}</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white hover:bg-[#9b2c2c]"
        >
          <Plus className="h-4 w-4" /> Add Belt
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : belts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] py-16">
          <p className="text-sm font-medium text-gray-500">No belts configured</p>
          <p className="text-xs text-gray-400 mt-1">Add your first belt rank to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {belts.map((b) => (
            <div key={b.id} className="flex items-center gap-4 rounded-lg border border-[#e2e8f0] bg-white px-4 py-3">
              <GripVertical className="h-4 w-4 shrink-0 text-gray-300" />
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold" style={{ borderColor: b.color, color: b.color }}>
                {b.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#1a1a2e]">{b.name}</p>
                <p className="text-xs text-gray-400 capitalize">{b.discipline} · Order {b.sortOrder}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(b)} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#1a1a2e]">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => handleDelete(b.id)} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#1a1a2e]">{editing ? "Edit Belt" : "Add Belt"}</h3>
              <button onClick={() => setShowModal(false)}><X className="h-5 w-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
              <div>
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none" placeholder="e.g. White Belt" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Discipline</label>
                <select value={beltDiscipline} onChange={(e) => setBeltDiscipline(e.target.value)} className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none">
                  {DISCIPLINES.map((d) => (<option key={d.value} value={d.value}>{d.label}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Color</label>
                <div className="mt-1 flex items-center gap-3">
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-9 cursor-pointer rounded border border-[#e2e8f0]" />
                  <input value={color} onChange={(e) => setColor(e.target.value)} className="flex-1 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm font-mono focus:border-[#c53030] focus:outline-none" placeholder="#ffffff" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Sort Order</label>
                <input type="number" min="0" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="mt-1 block w-24 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
                {saving ? "Saving..." : editing ? "Save Changes" : "Add Belt"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
