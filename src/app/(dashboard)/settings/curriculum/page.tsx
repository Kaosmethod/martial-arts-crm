"use client";

import { useState, useEffect } from "react";
import { getCurriculumItems, createCurriculumItem, updateCurriculumItem, deleteCurriculumItem } from "@/lib/actions/curriculum";
import { getSchoolBelts } from "@/lib/actions/belts";
import { Plus, X, Pencil, Trash2, ChevronDown, ChevronRight } from "lucide-react";

type Item = Awaited<ReturnType<typeof getCurriculumItems>>[number];
type Belt = Awaited<ReturnType<typeof getSchoolBelts>>[number];

const DISCIPLINES = [
  { value: "bjj", label: "BJJ" },
  { value: "muay-thai", label: "Muay Thai" },
  { value: "karate", label: "Karate" },
  { value: "tkd", label: "TKD" },
  { value: "judo", label: "Judo" },
];

const CATEGORIES = [
  { value: "technique", label: "Technique" },
  { value: "drill", label: "Drill" },
  { value: "requirement", label: "Requirement" },
  { value: "milestone", label: "Milestone" },
];

export default function CurriculumSettingsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [belts, setBelts] = useState<Belt[]>([]);
  const [loading, setLoading] = useState(true);
  const [discipline, setDiscipline] = useState("bjj");
  const [expandedRank, setExpandedRank] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("technique");
  const [rank, setRank] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    const [i, b] = await Promise.all([
      getCurriculumItems(discipline),
      getSchoolBelts(discipline),
    ]);
    setItems(i);
    setBelts(b);
    setLoading(false);
  }

  useEffect(() => { load(); }, [discipline]);

  const grouped = belts.map((belt) => ({
    belt,
    items: items.filter((i) => i.rank === belt.name),
  }));

  const uncategorized = items.filter((i) => !belts.some((b) => b.name === i.rank));

  function openNew() {
    setEditing(null);
    setTitle("");
    setDescription("");
    setCategory("technique");
    setRank(belts[0]?.name || "");
    setSortOrder("0");
    setShowModal(true);
    setError("");
  }

  function openEdit(item: Item) {
    setEditing(item);
    setTitle(item.title);
    setDescription(item.description || "");
    setCategory(item.category || "technique");
    setRank(item.rank);
    setSortOrder(String(item.sortOrder));
    setShowModal(true);
    setError("");
  }

  async function handleSave() {
    setError("");
    if (!title.trim()) { setError("Title is required"); return; }
    if (!rank) { setError("Belt rank is required"); return; }
    setSaving(true);
    try {
      const data = { title: title.trim(), description: description.trim() || "", category, rank, discipline, sortOrder: Number(sortOrder) };
      if (editing) {
        await updateCurriculumItem(editing.id, data);
      } else {
        await createCurriculumItem(data);
      }
      setShowModal(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this curriculum item?")) return;
    await deleteCurriculumItem(id);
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
            {DISCIPLINES.map((d) => (<option key={d.value} value={d.value}>{d.label}</option>))}
          </select>
          <p className="text-sm text-gray-500">{items.length} items across {belts.length} belts</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white hover:bg-[#9b2c2c]">
          <Plus className="h-4 w-4" /> Add Item
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : belts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] py-16">
          <p className="text-sm font-medium text-gray-500">No belts configured yet</p>
          <p className="text-xs text-gray-400 mt-1">Go to Settings &gt; Belt Ranks to add belts first.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {grouped.map(({ belt, items: beltItems }) => (
            <div key={belt.id} className="rounded-xl border border-[#e2e8f0] bg-white overflow-hidden">
              <button
                onClick={() => setExpandedRank(expandedRank === belt.id ? null : belt.id)}
                className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-gray-50"
              >
                {expandedRank === belt.id ? <ChevronDown className="h-4 w-4 text-gray-400" /> : <ChevronRight className="h-4 w-4 text-gray-400" />}
                <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold" style={{ borderColor: belt.color, color: belt.color }}>
                  {belt.name[0]}
                </div>
                <span className="font-medium text-[#1a1a2e]">{belt.name}</span>
                <span className="ml-auto text-sm text-gray-400">{beltItems.length} item{beltItems.length !== 1 ? "s" : ""}</span>
              </button>

              {expandedRank === belt.id && (
                <div className="border-t border-[#e2e8f0] px-5 py-3 space-y-2">
                  {beltItems.length === 0 ? (
                    <p className="text-sm text-gray-400 py-2">No items for this belt yet.</p>
                  ) : (
                    beltItems.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] px-3.5 py-2.5">
                        <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 capitalize">{item.category}</span>
                        <span className="flex-1 text-sm font-medium text-[#1a1a2e]">{item.title}</span>
                        {item.description && <span className="hidden sm:block text-xs text-gray-400 truncate max-w-[200px]">{item.description}</span>}
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(item)} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-[#1a1a2e]">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => handleDelete(item.id)} className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                  <button onClick={openNew} className="flex items-center gap-1.5 text-sm text-[#c53030] hover:underline pt-1">
                    <Plus className="h-3.5 w-3.5" /> Add item to {belt.name}
                  </button>
                </div>
              )}
            </div>
          ))}

          {uncategorized.length > 0 && (
            <div className="rounded-xl border border-[#e2e8f0] bg-white overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-3.5 bg-gray-50">
                <span className="font-medium text-[#1a1a2e]">Uncategorized</span>
                <span className="text-sm text-gray-400">{uncategorized.length} item{uncategorized.length !== 1 ? "s" : ""}</span>
              </div>
              <div className="px-5 py-3 space-y-2">
                {uncategorized.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] px-3.5 py-2.5">
                    <span className="text-sm font-medium text-[#1a1a2e]">{item.title}</span>
                    <span className="text-xs text-gray-400">(rank: {item.rank})</span>
                    <div className="ml-auto flex gap-1">
                      <button onClick={() => openEdit(item)} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-[#1a1a2e]">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => handleDelete(item.id)} className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#1a1a2e]">{editing ? "Edit Item" : "Add Curriculum Item"}</h3>
              <button onClick={() => setShowModal(false)}><X className="h-5 w-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}
              <div>
                <label className="block text-sm font-medium text-gray-700">Title</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none" placeholder="e.g. Armbar from Guard" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Belt Rank</label>
                  <select value={rank} onChange={(e) => setRank(e.target.value)} className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none">
                    {belts.map((b) => (<option key={b.id} value={b.name}>{b.name}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none">
                    {CATEGORIES.map((c) => (<option key={c.value} value={c.value}>{c.label}</option>))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Sort Order</label>
                <input type="number" min="0" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="mt-1 block w-24 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#c53030] focus:outline-none" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
                {saving ? "Saving..." : editing ? "Save Changes" : "Add Item"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
