"use client";

import { useState, useEffect } from "react";
import {
  getAllDocumentTemplates,
  createDocumentTemplate,
  updateDocumentTemplate,
} from "@/lib/actions/school-branding";
import { useRouter } from "next/navigation";

const TEMPLATE_TYPES = ["waiver", "contract", "agreement"] as const;
const PLACEHOLDERS = [
  "{{schoolName}}",
  "{{studentName}}",
  "{{studentFirstName}}",
  "{{studentLastName}}",
  "{{studentEmail}}",
  "{{studentPhone}}",
  "{{date}}",
  "{{beltRank}}",
  "{{discipline}}",
];

interface DocumentTemplate {
  id: string;
  name: string;
  type: string;
  isBuiltIn: boolean;
  isActive: boolean;
}

export default function DocumentsPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<string>("waiver");
  const [newContent, setNewContent] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getAllDocumentTemplates().then((data) => {
      setTemplates(data as DocumentTemplate[]);
      setLoading(false);
    });
  }, []);

  async function handleCreate() {
    if (!newName.trim()) { setError("Name is required"); return; }
    if (!newContent.trim()) { setError("Content is required"); return; }
    setCreating(true);
    setError("");
    try {
      await createDocumentTemplate({ name: newName, type: newType, content: newContent });
      setShowModal(false);
      setNewName("");
      setNewType("waiver");
      setNewContent("");
      const data = await getAllDocumentTemplates();
      setTemplates(data as DocumentTemplate[]);
      router.refresh();
    } catch {
      setError("Failed to create template");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(template: DocumentTemplate) {
    try {
      await updateDocumentTemplate(template.id, { isActive: !template.isActive });
      const data = await getAllDocumentTemplates();
      setTemplates(data as DocumentTemplate[]);
      router.refresh();
    } catch {
      // silently fail
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
        <p className="text-sm text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="text-lg font-semibold text-[#1a1a2e]">Document Templates</h2>
          <button
            onClick={() => { setShowModal(true); setError(""); }}
            className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
          >
            New Template
          </button>
        </div>

        {templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-gray-500">No document templates yet.</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {templates.map((template) => (
                <tr key={template.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#1a1a2e]">{template.name}</span>
                      {template.isBuiltIn && (
                        <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                          Built-in
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm capitalize text-gray-600">{template.type}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        template.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-50 text-gray-500"
                      }`}
                    >
                      {template.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleToggleActive(template)}
                      className={`text-sm font-medium ${
                        template.isActive
                          ? "text-gray-500 hover:text-gray-700"
                          : "text-green-600 hover:text-green-800"
                      }`}
                    >
                      {template.isActive ? "Deactivate" : "Activate"}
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
          <div className="w-full max-w-lg rounded-xl border border-[#e2e8f0] bg-white p-6">
            <h3 className="mb-4 text-lg font-semibold text-[#1a1a2e]">New Document Template</h3>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Waiver"
                  className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030]"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030]"
                >
                  {TEMPLATE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Content (HTML)</label>
                <textarea
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  rows={8}
                  placeholder="<p>I, {{studentName}}, agree to...</p>"
                  className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030]"
                />
              </div>

              <div className="rounded-lg bg-gray-50 p-3">
                <p className="mb-1 text-xs font-medium text-gray-600">Available placeholders:</p>
                <div className="flex flex-wrap gap-1">
                  {PLACEHOLDERS.map((p) => (
                    <code key={p} className="rounded bg-gray-200 px-1.5 py-0.5 text-xs text-gray-700">{p}</code>
                  ))}
                </div>
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={creating}
                className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
