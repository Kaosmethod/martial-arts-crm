import Link from "next/link";
import { getBillingOverview, getMembershipTypes, getInvoices } from "@/lib/actions/billing";
import { Plus, DollarSign, FileText, Users, AlertTriangle, CreditCard, Calendar } from "lucide-react";

const cycleLabels: Record<string, string> = {
  monthly: "/mo",
  annual: "/yr",
  "per-visit": "/visit",
};

const statusStyles: Record<string, string> = {
  paid: "bg-green-50 text-green-700",
  pending: "bg-yellow-50 text-yellow-700",
  overdue: "bg-red-50 text-red-700",
  cancelled: "bg-gray-50 text-gray-500",
};

export default async function BillingPage() {
  const [overview, membershipTypes, invoices] = await Promise.all([
    getBillingOverview(),
    getMembershipTypes(),
    getInvoices(),
  ]);

  const now = new Date();
  const revenueThisMonth = invoices
    .filter((i) => i.status === "paid" && i.paidAt && i.paidAt.getMonth() === now.getMonth() && i.paidAt.getFullYear() === now.getFullYear())
    .reduce((sum, i) => sum + i.amount, 0);

  const stats = [
    {
      label: "Revenue (MTD)",
      value: `$${revenueThisMonth.toFixed(0)}`,
      icon: DollarSign,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Open Invoices",
      value: overview.openInvoices,
      icon: FileText,
      color: "text-yellow-600",
      bg: "bg-yellow-50",
    },
    {
      label: "Active Memberships",
      value: overview.activeMemberships,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Overdue",
      value: overview.overdueCount,
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Billing</h1>
          <p className="mt-1 text-sm text-gray-500">
            ${overview.totalRevenue.toFixed(0)} total revenue · {invoices.length} invoices
          </p>
        </div>
        <Link
          href="/billing/invoices/new"
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Plus className="h-4 w-4" /> New Invoice
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[#e2e8f0] bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">{stat.label}</p>
              <div className={`rounded-lg ${stat.bg} p-2`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Membership Plans */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <CreditCard className="h-5 w-5 text-[#c53030]" /> Membership Plans
          </h2>
        </div>
        {membershipTypes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <CreditCard className="mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm text-gray-500">No membership plans configured.</p>
          </div>
        ) : (
          <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
            {membershipTypes.map((mt) => (
              <div
                key={mt.id}
                className="rounded-lg border border-[#e2e8f0] p-4 transition-colors hover:border-[#c53030]/30"
              >
                <h3 className="font-semibold text-[#1a1a2e]">{mt.name}</h3>
                <p className="mt-1 text-2xl font-bold text-[#c53030]">
                  ${mt.price}
                  <span className="text-sm font-normal text-gray-500">{cycleLabels[mt.billingCycle] || ""}</span>
                </p>
                <div className="mt-3 flex items-center gap-3 text-xs text-gray-500">
                  {mt.maxVisits ? (
                    <span>{mt.maxVisits} visits max</span>
                  ) : (
                    <span>Unlimited visits</span>
                  )}
                  <span>·</span>
                  <span>{mt._count.memberships} active</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Invoices */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <FileText className="h-5 w-5 text-[#c53030]" /> Recent Invoices
          </h2>
        </div>
        {invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="mb-3 h-10 w-10 text-gray-300" />
            <h3 className="text-sm font-medium text-[#1a1a2e]">No invoices yet</h3>
            <p className="mt-1 text-xs text-gray-500">Create an invoice to get started.</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Description</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {invoices.map((inv) => (
                <tr key={inv.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <span className="font-medium text-[#1a1a2e]">
                      {inv.student.firstName} {inv.student.lastName}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {inv.description || "—"}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-[#1a1a2e]">
                    ${inv.amount.toFixed(2)}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusStyles[inv.status] || "bg-gray-50 text-gray-600"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {inv.dueDate.toLocaleDateString()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
