"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, X, Users, Shield, UserCog } from "lucide-react";
import { createStaffMember, updateStaffMember, deleteStaffMember, createStaffRole, deleteStaffRole } from "@/lib/actions/staff";
import type { StaffMemberFormData } from "@/lib/actions/staff";

type StaffRole = { id: string; name: string; permissions: string; isCustom: boolean; _count?: { members: number } };
type StaffMember = { id: string; email: string; name: string; isActive: boolean; role: { id: string; name: string; permissions: string; isCustom: boolean } | null; lastLoginAt: string | Date | null };

const PERMISSION_LABELS: Record<string, string> = {
  view_students: "View Students",
  edit_students: "Edit Students",
  take_attendance: "Take Attendance",
  view_schedule: "View Schedule",
  checkin_students: "Check-in Students",
  collect_payments: "Collect Payments",
  manage_staff: "Manage Staff",
  view_reports: "View Reports",
  record_promotions: "Record Promotions",
  edit_settings: "Edit Settings",
};

export default function StaffClient({ members, roles }: { members: StaffMember[]; roles: StaffRole[] }) {
  const [view, setView] = useState<"members" | "roles">("members");
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  return (
    <div className="space-y-6">
      {/* View toggle */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          <button onClick={() => setView("members")}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium ${view === "members" ? "bg-white text-[#1a1a2e] shadow-sm" : "text-gray-600 hover:text-[#1a1a2e]"}`}>
            <Users className="h-4 w-4" /> Staff Members
          </button>
          <button onClick={() => setView("roles")}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium ${view === "roles" ? "bg-white text-[#1a1a2e] shadow-sm" : "text-gray-600 hover:text-[#1a1a2e]"}`}>
            <Shield className="h-4 w-4" /> Roles & Permissions
          </button>
        </div>
      </div>

      {view === "members" ? (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#1a1a2e]">Staff Members ({members.length})</h2>
            <button onClick={() => { setEditingMember(null); setShowMemberModal(true); setError(""); }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#333]">
              <Plus className="h-4 w-4" /> Add Staff
            </button>
          </div>
          {members.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
              <UserCog className="mb-4 h-12 w-12 text-gray-300" />
              <h3 className="text-lg font-medium text-[#1a1a2e]">No staff members</h3>
              <p className="mt-1 text-sm text-gray-500">Add instructors, front desk, and other staff with role-based access.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {members.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg border border-[#e2e8f0] bg-white p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1a1a2e] text-sm font-medium text-white">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[#1a1a2e]">{m.name}</p>
                        {!m.isActive && (
                          <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-600">Inactive</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">{m.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {m.role && (
                      <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">{m.role.name}</span>
                    )}
                    {m.lastLoginAt && <span className="text-xs text-gray-400">Last login: {new Date(m.lastLoginAt).toLocaleDateString()}</span>}
                    <button onClick={() => { setEditingMember(m); setShowMemberModal(true); setError(""); }}
                      className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#1a1a2e]">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={async () => {
                      if (!confirm(`Remove ${m.name}?`)) return;
                      await deleteStaffMember(m.id);
                      window.location.reload();
                    }} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#1a1a2e]">Roles & Permissions</h2>
            <button onClick={() => setShowRoleModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#333]">
              <Plus className="h-4 w-4" /> Create Role
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {roles.map((role) => {
              const perms = JSON.parse(role.permissions) as string[];
              return (
                <div key={role.id} className="rounded-xl border border-[#e2e8f0] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-[#d4af37]" />
                      <h3 className="font-medium text-[#1a1a2e]">{role.name}</h3>
                    </div>
                    {role.isCustom && (
                      <button onClick={async () => {
                        try {
                          await deleteStaffRole(role.id);
                          window.location.reload();
                        } catch (e) {
                          alert(e instanceof Error ? e.message : "Cannot delete role");
                        }
                      }} className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-400">{role._count?.members || 0} staff members</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {perms.map((p) => (
                      <span key={p} className="inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                        {PERMISSION_LABELS[p] || p}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Staff Member Modal */}
      {showMemberModal && (
        <StaffMemberModal
          editing={editingMember}
          roles={roles}
          onSave={async (data) => {
            setSaving(true); setError("");
            try {
              if (editingMember) {
                await updateStaffMember(editingMember.id, data);
              } else {
                await createStaffMember(data);
              }
              setShowMemberModal(false); setEditingMember(null);
              window.location.reload();
            } catch (e) {
              setError(e instanceof Error ? e.message : "Failed to save");
            } finally { setSaving(false); }
          }}
          onClose={() => { setShowMemberModal(false); setEditingMember(null); setError(""); }}
          saving={saving} error={error}
        />
      )}

      {/* Role Modal */}
      {showRoleModal && (
        <RoleModal
          onSave={async (data) => {
            setSaving(true); setError("");
            try {
              await createStaffRole(data);
              setShowRoleModal(false);
              window.location.reload();
            } catch (e) {
              setError(e instanceof Error ? e.message : "Failed to create role");
            } finally { setSaving(false); }
          }}
          onClose={() => { setShowRoleModal(false); setError(""); }}
          saving={saving} error={error}
        />
      )}
    </div>
  );
}

function StaffMemberModal({ editing, roles, onSave, onClose, saving, error }: {
  editing: StaffMember | null; roles: StaffRole[];
  onSave: (data: StaffMemberFormData) => Promise<void>;
  onClose: () => void; saving: boolean; error: string;
}) {
  const [name, setName] = useState(editing?.name || "");
  const [email, setEmail] = useState(editing?.email || "");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState(editing?.role?.id || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, email, password, roleId, isActive: editing?.isActive ?? true });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#1a1a2e]">{editing ? "Edit" : "Add"} Staff Member</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-gray-400" /></button>
        </div>
        {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email *</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">{editing ? "New Password (leave blank to keep)" : "Password *"}</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required={!editing} minLength={6}
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Role</label>
            <select value={roleId} onChange={(e) => setRoleId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]">
              <option value="">No role (custom)</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#333] disabled:opacity-50">
              {saving ? "Saving..." : editing ? "Save Changes" : "Add Staff"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RoleModal({ onSave, onClose, saving, error }: {
  onSave: (data: { name: string; permissions: string[] }) => Promise<void>;
  onClose: () => void; saving: boolean; error: string;
}) {
  const [name, setName] = useState("");
  const [perms, setPerms] = useState<string[]>([]);
  const allPermissions = Object.keys(PERMISSION_LABELS);

  const togglePerm = (p: string) => {
    setPerms((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#1a1a2e]">Create Role</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-gray-400" /></button>
        </div>
        {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <form onSubmit={(e) => { e.preventDefault(); onSave({ name, permissions: perms }); }} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Role Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g., Assistant Instructor"
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm outline-none focus:border-[#1a1a2e] focus:ring-1 focus:ring-[#1a1a2e]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
            <div className="grid grid-cols-2 gap-2">
              {allPermissions.map((p) => (
                <label key={p} className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] p-2 cursor-pointer hover:bg-gray-50">
                  <input type="checkbox" checked={perms.includes(p)} onChange={() => togglePerm(p)} className="rounded accent-[#1a1a2e]" />
                  <span className="text-sm text-gray-700">{PERMISSION_LABELS[p]}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#1a1a2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#333] disabled:opacity-50">
              {saving ? "Creating..." : "Create Role"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
