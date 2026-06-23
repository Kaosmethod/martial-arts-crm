"use client";

import { useState, useEffect } from "react";
import { getTrialBalance, getIncomeStatement, getBalanceSheet } from "@/lib/actions/bookkeeping";
import { Printer } from "lucide-react";

type TBRow = {
  id: string;
  accountNumber: string | null;
  name: string;
  type: string;
  debitTotal: number;
  creditTotal: number;
  balance: number;
};
type ISRow = { accountName: string; amount: number };
type BSRow = TBRow;

function fmt(n: number) {
  return n < 0 ? `(${Math.abs(n).toFixed(2)})` : n.toFixed(2);
}

const schoolName = "Martial Arts School";

export default function PrintoutPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [tb, setTb] = useState<TBRow[]>([]);
  const [is, setIs] = useState<any>(null);
  const [bs, setBs] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData(start?: string, end?: string) {
    const s = start ? new Date(start) : undefined;
    const e = end ? new Date(end) : undefined;
    const [tbData, isData, bsData] = await Promise.all([
      getTrialBalance(),
      getIncomeStatement(s, e),
      getBalanceSheet(),
    ]);
    setTb(tbData);
    setIs(isData);
    setBs(bsData);
  }

  function handleDateFilter() {
    loadData(startDate, endDate);
  }

  const typeOrder = ["asset", "liability", "equity", "revenue", "expense"];
  const typeLabels: Record<string, string> = {
    asset: "Assets",
    liability: "Liabilities",
    equity: "Equity",
    revenue: "Revenue",
    expense: "Expenses",
  };

  function groupByType(rows: TBRow[]) {
    const map: Record<string, TBRow[]> = {};
    for (const r of rows) {
      if (!map[r.type]) map[r.type] = [];
      map[r.type].push(r);
    }
    return typeOrder.filter((t) => map[t]).map((t) => ({ label: typeLabels[t], rows: map[t] }));
  }

  return (
    <div>
      {/* Controls — hidden when printing */}
      <div className="mb-6 flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Bookkeeping Report</h1>
          <p className="mt-1 text-sm text-gray-500">Standard printout for bookkeepers</p>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Printer className="h-4 w-4" /> Print
        </button>
      </div>

      {/* Date filter — hidden when printing */}
      <div className="mb-6 flex items-center gap-4 print:hidden">
        <div>
          <label className="block text-xs font-medium text-gray-600">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 block rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm outline-none focus:border-[#c53030]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1 block rounded-lg border border-[#e2e8f0] px-3 py-1.5 text-sm outline-none focus:border-[#c53030]"
          />
        </div>
        <button
          onClick={handleDateFilter}
          className="mt-5 rounded-lg border border-[#e2e8f0] px-4 py-1.5 text-sm text-gray-700 transition-colors hover:bg-gray-50"
        >
          Apply
        </button>
      </div>

      {/* Print content */}
      <div className="space-y-8 text-sm text-black">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-xl font-bold uppercase">{schoolName}</h1>
          <h2 className="mt-1 text-lg font-semibold">Bookkeeping Report</h2>
          <p className="mt-1 text-xs text-gray-600">
            {startDate || endDate
              ? `Period: ${startDate || "—"} to ${endDate || "—"}`
              : "All periods"}
          </p>
        </div>

        {/* Income Statement */}
        {is && (
          <section>
            <h3 className="mb-2 border-b border-black pb-1 text-base font-bold uppercase">Profit &amp; Loss</h3>
            <table className="w-full">
              <thead>
                <tr className="border-b border-black text-left text-xs font-semibold uppercase">
                  <th className="pb-1">Account</th>
                  <th className="pb-1 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-300">
                  <td colSpan={2} className="py-1 text-xs font-semibold uppercase">Revenue</td>
                </tr>
                {is.revenue.length === 0 ? (
                  <tr><td colSpan={2} className="py-1 text-gray-500">No revenue</td></tr>
                ) : (
                  is.revenue.map((r: ISRow) => (
                    <tr key={r.accountName}>
                      <td className="py-0.5 pl-4">{r.accountName}</td>
                      <td className="py-0.5 text-right">{fmt(r.amount)}</td>
                    </tr>
                  ))
                )}
                <tr className="font-semibold">
                  <td className="py-0.5">Total Revenue</td>
                  <td className="py-0.5 text-right">{fmt(is.totalRevenue)}</td>
                </tr>
                <tr className="border-b border-gray-300">
                  <td colSpan={2} className="py-1 text-xs font-semibold uppercase">Expenses</td>
                </tr>
                {is.expenses.length === 0 ? (
                  <tr><td colSpan={2} className="py-1 text-gray-500">No expenses</td></tr>
                ) : (
                  is.expenses.map((e: ISRow) => (
                    <tr key={e.accountName}>
                      <td className="py-0.5 pl-4">{e.accountName}</td>
                      <td className="py-0.5 text-right">{fmt(e.amount)}</td>
                    </tr>
                  ))
                )}
                <tr className="font-semibold">
                  <td className="py-0.5">Total Expenses</td>
                  <td className="py-0.5 text-right">{fmt(is.totalExpenses)}</td>
                </tr>
                <tr className="border-t-2 border-black font-bold">
                  <td className="py-1">Net Income</td>
                  <td className="py-1 text-right">{fmt(is.netIncome)}</td>
                </tr>
              </tbody>
            </table>
          </section>
        )}

        {/* Balance Sheet */}
        {bs && (
          <section>
            <h3 className="mb-2 border-b border-black pb-1 text-base font-bold uppercase">Balance Sheet</h3>
            <table className="w-full">
              <tbody>
                <tr className="border-b border-gray-300">
                  <td colSpan={2} className="py-1 text-xs font-semibold uppercase">Assets</td>
                </tr>
                {bs.assets.length === 0 ? (
                  <tr><td colSpan={2} className="py-0.5 text-gray-500">No assets</td></tr>
                ) : (
                  bs.assets.map((a: BSRow) => (
                    <tr key={a.id}>
                      <td className="py-0.5 pl-4">{a.name}</td>
                      <td className="py-0.5 text-right">{fmt(a.balance)}</td>
                    </tr>
                  ))
                )}
                <tr className="font-semibold">
                  <td className="py-0.5">Total Assets</td>
                  <td className="py-0.5 text-right">{fmt(bs.totalAssets)}</td>
                </tr>
                <tr className="border-b border-gray-300">
                  <td colSpan={2} className="py-1 text-xs font-semibold uppercase">Liabilities</td>
                </tr>
                {bs.liabilities.length === 0 ? (
                  <tr><td colSpan={2} className="py-0.5 text-gray-500">No liabilities</td></tr>
                ) : (
                  bs.liabilities.map((l: BSRow) => (
                    <tr key={l.id}>
                      <td className="py-0.5 pl-4">{l.name}</td>
                      <td className="py-0.5 text-right">{fmt(l.balance)}</td>
                    </tr>
                  ))
                )}
                <tr className="font-semibold">
                  <td className="py-0.5">Total Liabilities</td>
                  <td className="py-0.5 text-right">{fmt(bs.totalLiabilities)}</td>
                </tr>
                <tr className="border-b border-gray-300">
                  <td colSpan={2} className="py-1 text-xs font-semibold uppercase">Equity</td>
                </tr>
                {bs.equity.length === 0 ? (
                  <tr><td colSpan={2} className="py-0.5 text-gray-500">No equity</td></tr>
                ) : (
                  bs.equity.map((e: BSRow) => (
                    <tr key={e.id}>
                      <td className="py-0.5 pl-4">{e.name}</td>
                      <td className="py-0.5 text-right">{fmt(e.balance)}</td>
                    </tr>
                  ))
                )}
                <tr className="font-semibold">
                  <td className="py-0.5">Total Equity</td>
                  <td className="py-0.5 text-right">{fmt(bs.totalEquity)}</td>
                </tr>
                <tr className="border-t-2 border-black font-bold">
                  <td className="py-1">Total Liabilities &amp; Equity</td>
                  <td className="py-1 text-right">{fmt(bs.totalLiabilities + bs.totalEquity)}</td>
                </tr>
              </tbody>
            </table>
          </section>
        )}

        {/* Trial Balance */}
        {tb.length > 0 && (
          <section>
            <h3 className="mb-2 border-b border-black pb-1 text-base font-bold uppercase">Trial Balance</h3>
            <table className="w-full">
              <thead>
                <tr className="border-b border-black text-left text-xs font-semibold uppercase">
                  <th className="pb-1">Account #</th>
                  <th className="pb-1">Name</th>
                  <th className="pb-1 text-right">Debits</th>
                  <th className="pb-1 text-right">Credits</th>
                  <th className="pb-1 text-right">Balance</th>
                </tr>
              </thead>
              <tbody>
                {groupByType(tb).map((group) => (
                  <>
                    <tr key={group.label} className="border-b border-gray-300">
                      <td colSpan={5} className="py-1 text-xs font-semibold uppercase">{group.label}</td>
                    </tr>
                    {group.rows.map((row) => (
                      <tr key={row.id}>
                        <td className="py-0.5 text-gray-600">{row.accountNumber || "—"}</td>
                        <td className="py-0.5">{row.name}</td>
                        <td className="py-0.5 text-right">{row.debitTotal > 0 ? fmt(row.debitTotal) : "—"}</td>
                        <td className="py-0.5 text-right">{row.creditTotal > 0 ? fmt(row.creditTotal) : "—"}</td>
                        <td className="py-0.5 text-right">{fmt(row.balance)}</td>
                      </tr>
                    ))}
                  </>
                ))}
                <tr className="border-t-2 border-black font-bold">
                  <td colSpan={2} className="py-1">Totals</td>
                  <td className="py-1 text-right">{fmt(tb.reduce((s, r) => s + r.debitTotal, 0))}</td>
                  <td className="py-1 text-right">{fmt(tb.reduce((s, r) => s + r.creditTotal, 0))}</td>
                  <td className="py-1 text-right">{fmt(tb.reduce((s, r) => s + r.balance, 0))}</td>
                </tr>
              </tbody>
            </table>
          </section>
        )}
      </div>
    </div>
  );
}
