"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getFamilyGroups, createFamilyGroup, addStudentToFamily, removeStudentFromFamily, updateSiblingDiscount } from "@/lib/actions/family";
import { getStudents } from "@/lib/actions/students";
import { Users, Plus, X, Percent, UserPlus, ChevronDown, ChevronRight } from "lucide-react";

type FamilyGroup = Awaited<ReturnType<typeof getFamilyGroups>>[number];
type Student = Awaited<ReturnType<typeof getStudents>>[number];

export default function FamiliesPage() {
  const router = useRouter();
  const [families, setFamilies] = useState<FamilyGroup[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDiscount, setNewDiscount] = useState("");
  const [creating, setCreating] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addFamilyId, setAddFamilyId] = useState("");
  const [addStudentId, setAddStudentId] = useState("");
  const [adding, setAdding] = useState(false);

  const [editDiscount, setEditDiscount] = useState<{ id: string; val: string } | null>(null);
  const [savingDiscount, setSavingDiscount] = useState(false);

  useEffect(() => {
    Promise.all([getFamilyGroups(), getStudents()]).then(([f, s]) => {
      setFamilies(f);
      setStudents(s);
      setLoading(false);
    });
  }, []);

  async function handleCreateFamily() {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await createFamilyGroup(newName.trim(), newDiscount ? Number(newDiscount) : undefined);
      setShowCreateModal(false);
      setNewName("");
      setNewDiscount("");
      const f = await getFamilyGroups();
      setFamilies(f);
    } catch {
      alert("Failed to create family");
    } finally {
      setCreating(false);
    }
  }

  async function handleAddStudent() {
    if (!addFamilyId || !addStudentId) return;
    setAdding(true);
    try {
      await addStudentToFamily(addStudentId, addFamilyId);
      setShowAddModal(false);
      setAddFamilyId("");
      setAddStudentId("");
      const f = await getFamilyGroups();
      setFamilies(f);
    } catch {
      alert("Failed to add student");
    } finally {
      setAdding(false);
    }
  }

  async function handleRemoveStudent(studentId: string) {
    try {
      await removeStudentFromFamily(studentId);
      const f = await getFamilyGroups();
      setFamilies(f);
    } catch {
      alert("Failed to remove student");
    }
  }

  async function handleSaveDiscount(familyId: string) {
    if (!editDiscount) return;
    setSavingDiscount(true);
    try {
      await updateSiblingDiscount(familyId, Number(editDiscount.val));
      setEditDiscount(null);
      const f = await getFamilyGroups();
      setFamilies(f);
    } catch {
      alert("Failed to update discount");
    } finally {
      setSavingDiscount(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-gray-500">Loading...</p>
      </div>
    );
  }

  const studentsNotInFamily = students.filter((s) => !s.familyGroup);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{families.length} family group{families.length !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            disabled={studentsNotInFamily.length === 0}
            className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            Add Student
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
          >
            <Plus className="h-4 w-4" />
            Create Family
          </button>
        </div>
      </div>

      {families.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <Users className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-[#1a1a2e]">No family groups yet</h3>
          <p className="mt-1 text-sm text-gray-500">Create a family group to link students and apply sibling discounts.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {families.map((family) => {
            const isExpanded = expandedId === family.id;
            return (
              <div key={family.id} className="rounded-xl border border-[#e2e8f0] bg-white">
                <button
                  onClick={() => setExpandedId(isExpanded ? null : family.id)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left transition-colors hover:bg-gray-50"
                >
                  <div className="flex items-center gap-4">
                    {isExpanded ? <ChevronDown className="h-4 w-4 text-gray-400" /> : <ChevronRight className="h-4 w-4 text-gray-400" />}
                    <div>
                      <span className="font-medium text-[#1a1a2e]">{family.name || "Unnamed Family"}</span>
                      <span className="ml-3 text-sm text-gray-500">{family._count.members} member{family._count.members !== 1 ? "s" : ""}</span>
                    </div>
                  </div>
                  {family.siblingDiscount != null && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                      <Percent className="h-3 w-3" /> {(family.siblingDiscount * 100).toFixed(0)}% off siblings
                    </span>
                  )}
                </button>

                {isExpanded && (
                  <div className="border-t border-[#e2e8f0] px-6 py-4">
                    {/* Discount editor */}
                    <div className="mb-4 flex items-center gap-3">
                      <label className="text-sm text-gray-600">Sibling Discount:</label>
                      {editDiscount?.id === family.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={editDiscount.val}
                            onChange={(e) => setEditDiscount({ id: family.id, val: e.target.value })}
                            className="w-20 rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm outline-none focus:border-[#c53030]"
                          />
                          <span className="text-sm text-gray-500">%</span>
                          <button
                            onClick={() => handleSaveDiscount(family.id)}
                            disabled={savingDiscount}
                            className="rounded bg-[#c53030] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditDiscount(null)}
                            className="rounded border border-[#e2e8f0] px-3 py-1.5 text-xs font-medium text-gray-600"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setEditDiscount({ id: family.id, val: String((family.siblingDiscount || 0) * 100) })}
                          className="text-sm text-[#c53030] hover:underline"
                        >
                          {family.siblingDiscount != null
                            ? `${(family.siblingDiscount * 100).toFixed(0)}%`
                            : "Set discount"}
                        </button>
                      )}
                    </div>

                    {/* Members */}
                    <div className="space-y-2">
                      {family.members.length === 0 ? (
                        <p className="text-sm text-gray-400">No members in this family.</p>
                      ) : (
                        family.members.map((member) => (
                          <div key={member.id} className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-3">
                            <Link
                              href={`/students/${member.id}`}
                              className="text-sm font-medium text-[#1a1a2e] hover:text-[#c53030]"
                            >
                              {member.firstName} {member.lastName}
                            </Link>
                            <button
                              onClick={() => handleRemoveStudent(member.id)}
                              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-500"
                              title="Remove from family"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Family Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#1a1a2e]">Create Family Group</h2>
              <button onClick={() => setShowCreateModal(false)}><X className="h-5 w-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Family Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Smith Family"
                  className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Sibling Discount (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={newDiscount}
                  onChange={(e) => setNewDiscount(e.target.value)}
                  placeholder="e.g. 10"
                  className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowCreateModal(false)} className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700">Cancel</button>
              <button onClick={handleCreateFamily} disabled={creating || !newName.trim()} className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
                {creating ? "Creating..." : "Create Family"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#1a1a2e]">Add Student to Family</h2>
              <button onClick={() => setShowAddModal(false)}><X className="h-5 w-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Family</label>
                <select
                  value={addFamilyId}
                  onChange={(e) => setAddFamilyId(e.target.value)}
                  className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
                >
                  <option value="">Select family...</option>
                  {families.map((f) => (
                    <option key={f.id} value={f.id}>{f.name || "Unnamed"}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Student</label>
                <select
                  value={addStudentId}
                  onChange={(e) => setAddStudentId(e.target.value)}
                  className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#c53030]"
                >
                  <option value="">Select student...</option>
                  {studentsNotInFamily.map((s) => (
                    <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowAddModal(false)} className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700">Cancel</button>
              <button onClick={handleAddStudent} disabled={adding || !addFamilyId || !addStudentId} className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
                {adding ? "Adding..." : "Add Student"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
