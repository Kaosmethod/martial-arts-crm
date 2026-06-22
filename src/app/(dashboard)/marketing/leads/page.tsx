import Link from "next/link";
import { getLeads } from "@/lib/actions/marketing";
import { Plus, Search, UserPlus } from "lucide-react";

const statusColors: Record<string, string> = {
  new: "bg-blue-50 text-blue-700",
  contacted: "bg-amber-50 text-amber-700",
  toured: "bg-purple-50 text-purple-700",
  enrolled: "bg-green-50 text-green-700",
  lost: "bg-gray-100 text-gray-500",
};

const sourceLabels: Record<string, string> = {
  facebook: "Facebook",
  google: "Google",
  referral: "Referral",
  "walk-in": "Walk-In",
  other: "Other",
};

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string; status?: string }>;
}) {
  const { source, status } = await searchParams;
  const leads = await getLeads();

  const filtered = leads.filter((lead) => {
    if (source && lead.source !== source) return false;
    if (status && lead.status !== status) return false;
    return true;
  });

  const sources = [...new Set(leads.map((l) => l.source).filter(Boolean))] as string[];
  const statuses = [...new Set(leads.map((l) => l.status))] as string[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Leads</h1>
          <p className="mt-1 text-sm text-gray-500">
            {filtered.length} lead{filtered.length !== 1 ? "s" : ""}
            {(source || status) && ` (filtered)`}
          </p>
        </div>
        <Link
          href="/marketing/leads/new"
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Plus className="h-4 w-4" />
          Add Lead
        </Link>
      </div>

      {/* Filters */}
      <form className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            name="q"
            type="search"
            placeholder="Search leads..."
            className="w-full rounded-lg border border-[#e2e8f0] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
          />
        </div>
        <select
          name="source"
          defaultValue={source || ""}
          className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
        >
          <option value="">All Sources</option>
          {sources.map((s) => (
            <option key={s} value={s}>
              {sourceLabels[s] || s}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={status || ""}
          className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
        >
          <option value="">All Statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
        {(source || status) && (
          <Link
            href="/marketing/leads"
            className="rounded-lg border border-[#e2e8f0] px-3 py-2.5 text-sm text-gray-500 hover:bg-gray-50"
          >
            Clear
          </Link>
        )}
      </form>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <UserPlus className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-[#1a1a2e]">No leads found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {leads.length === 0 ? "Add your first lead to get started." : "Try adjusting your filters."}
          </p>
          {leads.length === 0 && (
            <Link
              href="/marketing/leads/new"
              className="mt-4 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white hover:bg-[#9b2c2c]"
            >
              Add Lead
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Contact</th>
                <th className="px-6 py-3">Source</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {filtered.map((lead) => (
                <tr key={lead.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <span className="font-medium text-[#1a1a2e]">
                      {lead.firstName} {lead.lastName}
                    </span>
                    {lead.student && (
                      <span className="ml-2 inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                        Student
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-600">{lead.email || "—"}</div>
                    <div className="text-xs text-gray-400">{lead.phone || "—"}</div>
                  </td>
                  <td className="px-6 py-4">
                    {lead.source ? (
                      <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                        {sourceLabels[lead.source] || lead.source}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusColors[lead.status] || "bg-gray-100 text-gray-600"}`}>
                      {lead.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {new Date(lead.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
