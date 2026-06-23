"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, Search, PlayCircle, X, AlertCircle, Wand2, Play, ChevronDown } from "lucide-react";
import { createCurriculumItem, updateCurriculumItem, deleteCurriculumItem, deleteAllCurriculumItems, generateCurriculumFromTemplate } from "@/lib/actions/curriculum";
import type { CurriculumFormData } from "@/lib/actions/curriculum";

type Belt = { name: string; color: string; sortOrder: number; discipline: string };
type Video = { id: string; title: string; url: string };
type CurriculumItem = {
  id: string; discipline: string; rank: string; title: string;
  description: string | null; category: string | null; sortOrder: number;
  video: Video | null; videoId: string | null; _count: { progress: number };
};

export default function CurriculumClient({
  belts, items: initialItems, disciplines,
}: {
  belts: Belt[]; items: CurriculumItem[]; disciplines: string[];
}) {
  const [items, setItems] = useState(initialItems);
  const [discipline, setDiscipline] = useState(disciplines[0] || "general");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [editing, setEditing] = useState<CurriculumItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const filteredDisciplineBelts = belts.filter((b) => b.discipline === discipline);
  const disciplineItems = items.filter((i) => i.discipline === discipline);

  const ranks = [...new Set(disciplineItems.map((i) => i.rank))].sort(
    (a, b) => filteredDisciplineBelts.findIndex((fb) => fb.name.toLowerCase() === a) -
             filteredDisciplineBelts.findIndex((fb) => fb.name.toLowerCase() === b)
  );

  const filteredItems = search
    ? disciplineItems.filter((i) => i.title.toLowerCase().includes(search.toLowerCase()))
    : disciplineItems;

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this curriculum item?")) return;
    try {
      await deleteCurriculumItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Delete ALL curriculum items for ${discipline.toUpperCase()}? This cannot be undone.`)) return;
    try {
      await deleteAllCurriculumItems(discipline);
      setItems((prev) => prev.filter((i) => i.discipline !== discipline));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Curriculum</h1>
          <p className="mt-1 text-sm text-gray-500">Manage techniques and requirements per belt rank</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowGenerateModal(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#d4af37] px-4 py-2.5 text-sm font-medium text-[#d4af37] transition-colors hover:bg-[#d4af37]/5"
          >
            <Wand2 className="h-4 w-4" /> Auto-Generate
          </button>
          <button
            onClick={() => { setEditing(null); setShowModal(true); setError(""); }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1a1a2e] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#333]"
          >
            <Plus className="h-4 w-4" /> Add Item
          </button>
        </div>
      </div>

      {/* Discipline Tabs + Bulk Actions */}
      <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-2">
        <div className="flex gap-2">
          {disciplines.map((d) => (
            <button
              key={d}
              onClick={() => setDiscipline(d)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                discipline === d ? "bg-[#1a1a2e] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {d.toUpperCase()}
            </button>
          ))}
        </div>
        <button
          onClick={handleBulkDelete}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50"
        >
          Clear All {discipline.toUpperCase()}
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search curriculum items..."
          className="w-full rounded-lg border border-[#e2e8f0] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]"
        />
      </div>

      {/* Items grouped by rank */}
      {ranks.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <AlertCircle className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-[#1a1a2e]">No curriculum items</h3>
          <p className="mt-1 text-sm text-gray-500">Add items manually or use Auto-Generate to create a starter set.</p>
        </div>
      )}

      {ranks.map((rank) => {
        const rankItems = filteredItems.filter((i) => i.rank === rank);
        const belt = filteredDisciplineBelts.find((b) => b.name.toLowerCase() === rank);
        return (
          <div key={rank} className="rounded-xl border border-[#e2e8f0] bg-white p-6">
            <div className="mb-4 flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-full"
                style={{ backgroundColor: belt?.color || "#e2e8f0" }}
              >
                <span className="text-sm font-bold" style={{ color: belt?.color === "#ffffff" ? "#1a1a2e" : "#fff" }}>
                  {rank.charAt(0).toUpperCase()}
                </span>
              </div>
              <h2 className="text-lg font-semibold text-[#1a1a2e]">
                {rank.charAt(0).toUpperCase() + rank.slice(1)} Belt
              </h2>
              <span className="text-xs text-gray-400">({rankItems.length} items)</span>
            </div>
            <div className="space-y-2">
              {rankItems.map((item) => (
                <div key={item.id} className="flex items-start gap-3 rounded-lg border border-[#e2e8f0] p-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-[#1a1a2e]">{item.title}</p>
                      {item.category && (
                        <span className="inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{item.category}</span>
                      )}
                      <span className="text-xs text-gray-400">#{item.sortOrder}</span>
                    </div>
                    {item.description && <p className="mt-0.5 text-xs text-gray-500">{item.description}</p>}
                    {item.video && (
                      <a href={item.video.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-[#d4af37] hover:underline">
                        <PlayCircle className="h-3 w-3" /> {item.video.title}
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-gray-400">{item._count.progress} tracked</span>
                    <button onClick={() => { setEditing(item); setShowModal(true); setError(""); }} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#1a1a2e]">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => handleDelete(item.id)} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Add/Edit Modal */}
      {showModal && (
        <CurriculumModal
          editing={editing}
          discipline={discipline}
          belts={filteredDisciplineBelts}
          onSave={async (data) => {
            setSaving(true); setError("");
            try {
              if (editing) {
                const updated = await updateCurriculumItem(editing.id, data);
                setItems((prev) => prev.map((i) => i.id === editing.id ? { ...i, ...updated } : i));
              } else {
                const created = await createCurriculumItem(data);
                setItems((prev) => [...prev, created as any]);
              }
              setShowModal(false); setEditing(null);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Failed to save");
            } finally { setSaving(false); }
          }}
          onClose={() => { setShowModal(false); setEditing(null); setError(""); }}
          saving={saving}
          error={error}
        />
      )}

      {/* Auto-Generate Modal */}
      {showGenerateModal && (
        <GenerateModal
          discipline={discipline}
          disciplines={disciplines}
          onGenerate={async (disc, template) => {
            setSaving(true); setError("");
            try {
              const result = await generateCurriculumFromTemplate(disc, template);
              setShowGenerateModal(false);
              window.location.reload();
            } catch (e) {
              setError(e instanceof Error ? e.message : "Failed to generate");
            } finally { setSaving(false); }
          }}
          onClose={() => { setShowGenerateModal(false); setError(""); }}
          saving={saving}
          error={error}
        />
      )}
    </div>
  );
}

function CurriculumModal({
  editing, discipline, belts, onSave, onClose, saving, error,
}: {
  editing: CurriculumItem | null;
  discipline: string;
  belts: Belt[];
  onSave: (data: CurriculumFormData) => Promise<void>;
  onClose: () => void;
  saving: boolean;
  error: string;
}) {
  const [title, setTitle] = useState(editing?.title || "");
  const [rank, setRank] = useState(editing?.rank || "");
  const [description, setDescription] = useState(editing?.description || "");
  const [category, setCategory] = useState(editing?.category || "");
  const [sortOrder, setSortOrder] = useState(String(editing?.sortOrder ?? 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({ discipline, rank, title, description, category, sortOrder: parseInt(sortOrder) || 0 });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#1a1a2e]">{editing ? "Edit" : "Add"} Curriculum Item</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-gray-400" /></button>
        </div>
        {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Rank *</label>
            <select value={rank} onChange={(e) => setRank(e.target.value)} required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]">
              <option value="">Select rank...</option>
              {belts.map((b) => (
                <option key={b.name} value={b.name.toLowerCase()}>{b.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Title *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Category</label>
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="technique, drill, requirement..."
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Sort Order</label>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving}
              className="rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#333] disabled:opacity-50">
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function GenerateModal({
  discipline, disciplines, onGenerate, onClose, saving, error,
}: {
  discipline: string;
  disciplines: string[];
  onGenerate: (discipline: string, template: string) => Promise<void>;
  onClose: () => void;
  saving: boolean;
  error: string;
}) {
  const [selectedDiscipline, setSelectedDiscipline] = useState(discipline);
  const [templates, setTemplates] = useState<string[]>([discipline]);
  const [selectedTemplate, setSelectedTemplate] = useState(discipline);

  const available = disciplines.filter((d) => {
    return ["bjj", "muay-thai", "karate", "tkd", "judo"].includes(d);
  });

  const handleGenerate = () => {
    onGenerate(selectedDiscipline, selectedTemplate);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-[#d4af37]" />
            <h2 className="text-lg font-semibold text-[#1a1a2e]">Auto-Generate Curriculum</h2>
          </div>
          <button onClick={onClose}><X className="h-5 w-5 text-gray-400" /></button>
        </div>

        {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <p className="mb-4 text-sm text-gray-500">
          Generate a starter set of curriculum items for a discipline. Items will be created for each belt rank you have configured.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Discipline</label>
            <div className="flex flex-wrap gap-2">
              {available.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => { setSelectedDiscipline(d); setSelectedTemplate(d); }}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    selectedDiscipline === d
                      ? "bg-[#1a1a2e] text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {d.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Template</label>
            <div className="rounded-lg border border-[#e2e8f0] bg-gray-50 p-3">
              <p className="text-sm font-medium text-[#1a1a2e]">
                {selectedTemplate === "bjj" ? "Brazilian Jiu-Jitsu Foundation" :
                 selectedTemplate === "karate" ? "Karate Foundation" :
                 selectedTemplate === "muay-thai" ? "Muay Thai Foundation" :
                 selectedTemplate === "tkd" ? "Taekwondo Foundation" :
                 selectedTemplate === "judo" ? "Judo Foundation" : "Standard"}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {selectedTemplate === "bjj" ? "3 ranks (white, blue, purple), 28 items" :
                 selectedTemplate === "karate" ? "2 ranks (white, yellow), 15 items" :
                 "Basic technique and requirement items per rank"}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose}
            className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button type="button" onClick={handleGenerate} disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#d4af37] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#b8962e] disabled:opacity-50">
            <Wand2 className="h-4 w-4" />
            {saving ? "Generating..." : "Generate"}
          </button>
        </div>
      </div>
    </div>
  );
}
