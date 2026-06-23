"use client";

import { useState } from "react";
import { recordPayment } from "@/lib/actions/payments";
import { Calendar } from "lucide-react";
import { useRouter } from "next/navigation";

const statusStyles: Record<string, string> = {
  paid: "bg-green-50 text-green-700",
  pending: "bg-yellow-50 text-yellow-700",
  overdue: "bg-red-50 text-red-700",
  cancelled: "bg-gray-50 text-gray-500",
};

type Invoice = {
  id: string;
  student: { id: string; firstName: string; lastName: string };
  amount: number;
  description: string | null;
  status: string;
  dueDate: Date;
};

export default function InvoiceList({ invoices }: { invoices: Invoice[] }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [method, setMethod] = useState("cash");
  const [saving, setSaving] = useState(false);

  async function handleRecordPayment() {
    if (!selectedInvoice) return;
    setSaving(true);
    try {
      await recordPayment({
        invoiceId: selectedInvoice.id,
        amount: selectedInvoice.amount,
        method: method as "paypal" | "stripe" | "cash" | "check" | "manual",
        status: "completed",
      });
      setModalOpen(false);
      setSelectedInvoice(null);
      router.refresh();
    } catch {
      alert("Failed to record payment");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <table className="w-full">
        <thead>
          <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
            <th className="px-6 py-3">Student</th>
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
              <td className="px-6 py-4">
                {inv.status !== "paid" && (
                  <button
                    onClick={() => {
                      setSelectedInvoice(inv);
                      setMethod("cash");
                      setModalOpen(true);
                    }}
                    className="rounded bg-[#c53030] px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-[#9b2c2c]"
                  >
                    Record Payment
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {modalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-semibold text-[#1a1a2e]">Record Payment</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Student</label>
                <input
                  type="text"
                  value={`${selectedInvoice.student.firstName} ${selectedInvoice.student.lastName}`}
                  readOnly
                  className="w-full rounded-lg border border-[#e2e8f0] bg-gray-50 px-3 py-2 text-sm text-gray-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Amount</label>
                <input
                  type="text"
                  value={`$${selectedInvoice.amount.toFixed(2)}`}
                  readOnly
                  className="w-full rounded-lg border border-[#e2e8f0] bg-gray-50 px-3 py-2 text-sm text-gray-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#1a1a2e]">Payment Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030]"
                >
                  <option value="cash">Cash</option>
                  <option value="check">Check</option>
                  <option value="manual">Manual</option>
                  <option value="paypal">PayPal</option>
                  <option value="stripe">Stripe</option>
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => { setModalOpen(false); setSelectedInvoice(null); }}
                className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleRecordPayment}
                disabled={saving}
                className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Confirm Payment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
