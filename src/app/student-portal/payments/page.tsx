import { redirect } from "next/navigation";
import { getStudentSession } from "@/lib/student-auth";
import { getStudentInvoices, getStudentMembershipInfo } from "@/lib/actions/student-payments";
import Link from "next/link";
import { ArrowLeft, CreditCard, DollarSign, FileText } from "lucide-react";
import { PayOnlineButton } from "./pay-online-button";

const statusStyles: Record<string, string> = {
  paid: "bg-green-50 text-green-700",
  pending: "bg-yellow-50 text-yellow-700",
  overdue: "bg-red-50 text-red-700",
  cancelled: "bg-gray-50 text-gray-500",
};

export default async function StudentPaymentsPage() {
  const session = await getStudentSession();
  if (!session) redirect("/student-portal/login");

  const [invoices, membershipInfo] = await Promise.all([
    getStudentInvoices(),
    getStudentMembershipInfo(),
  ]);

  const totalDue = invoices.filter((i) => i.status === "pending" || i.status === "overdue").reduce((s, i) => s + i.amount, 0);
  const paidInvoices = invoices.filter((i) => i.status === "paid");

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link
          href="/student-portal/dashboard"
          className="rounded-lg border border-[#e2e8f0] bg-white p-2 text-gray-600 transition-colors hover:bg-gray-50"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Payments</h1>
          <p className="mt-1 text-sm text-gray-500">View invoices and manage payments</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Total Due</p>
            <div className="rounded-lg bg-red-50 p-2">
              <DollarSign className="h-4 w-4 text-red-600" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">${totalDue.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Invoices</p>
            <div className="rounded-lg bg-blue-50 p-2">
              <FileText className="h-4 w-4 text-blue-600" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">{invoices.length}</p>
        </div>
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500">Paid</p>
            <div className="rounded-lg bg-green-50 p-2">
              <CreditCard className="h-4 w-4 text-green-600" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1a1a2e]">{paidInvoices.length}</p>
        </div>
      </div>

      {membershipInfo?.agreement && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#1a1a2e]">Billing Agreement</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Plan</p>
              <p className="mt-1 font-medium text-[#1a1a2e]">{membershipInfo.agreement.membershipType.name}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Billing</p>
              <p className="mt-1 font-medium text-[#1a1a2e]">
                ${membershipInfo.agreement.membershipType.price} /{" "}
                {membershipInfo.agreement.membershipType.billingCycle}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Status</p>
              <span className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                membershipInfo.agreement.autoBill ? "bg-green-50 text-green-700" : "bg-yellow-50 text-yellow-700"
              }`}>
                {membershipInfo.agreement.autoBill ? "Auto-Bill Active" : "Manual"}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        <div className="border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="text-lg font-semibold text-[#1a1a2e]">Invoice History</h2>
        </div>
        {invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm text-gray-500">No invoices yet.</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3">Description</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Due Date</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {invoices.map((inv) => (
                <tr key={inv.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-[#1a1a2e]">{inv.description || "Invoice"}</td>
                  <td className="px-6 py-4 font-medium text-[#1a1a2e]">${inv.amount.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyles[inv.status] || ""}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{inv.dueDate.toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    {inv.status === "pending" || inv.status === "overdue" ? (
                      <div className="flex items-center gap-2">
                        <form action={async () => {
                          "use server";
                          const { studentMakePayment } = await import("@/lib/actions/student-payments");
                          await studentMakePayment(inv.id);
                        }}>
                          <button
                            type="submit"
                            className="rounded-lg border border-[#c53030] px-3 py-1.5 text-xs font-medium text-[#c53030] transition-colors hover:bg-[#c53030] hover:text-white"
                          >
                            Pay Now
                          </button>
                        </form>
                        <PayOnlineButton
                          invoiceId={inv.id}
                          studentId={session.id}
                          schoolId={session.schoolId}
                        />
                      </div>
                    ) : null}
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
