"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  getTrialBalance,
  getIncomeStatement,
  getBalanceSheet,
} from "@/lib/actions/bookkeeping";
import { DollarSign, FileText, Printer } from "lucide-react";

type TrialBalanceRow = {
  id: string;
  accountNumber: string | null;
  name: string;
  type: string;
  debitTotal: number;
  creditTotal: number;
  balance: number;
};

type ISRow = { accountName: string; amount: number };
type BSRow = {
  id: string;
  accountNumber: string | null;
  name: string;
  type: string;
  debitTotal: number;
  creditTotal: number;
  balance: number;
};

type TBData = TrialBalanceRow[];
type ISData = { revenue: ISRow[]; expenses: ISRow[]; totalRevenue: number; totalExpenses: number; netIncome: number };
type BSData = { assets: BSRow[]; liabilities: BSRow[]; equity: BSRow[]; totalAssets: number; totalLiabilities: number; totalEquity: number };

const tabs = ["Trial Balance", "Income Statement", "Balance Sheet"] as const;

function fmt(n: number) {
  return n < 0 ? `(${Math.abs(n).toFixed(2)})` : n.toFixed(2);
}

function groupByType(rows: TrialBalanceRow[]) {
  const order = ["asset", "liability", "equity", "revenue", "expense"];
  const labels: Record<string, string> = {
    asset: "Assets",
    liability: "Liabilities",
    equity: "Equity",
    revenue: "Revenue",
    expense: "Expenses",
  };
  const map: Record<string, TrialBalanceRow[]> = {};
  for (const r of rows) {
    if (!map[r.type]) map[r.type] = [];
    map[r.type].push(r);
  }
  return order.filter((t) => map[t]).map((t) => ({ type: t, label: labels[t], rows: map[t] }));
}

export default function BookkeepingPage() {
  const [activeTab, setActiveTab] = useState<number>(0);
  const [tb, setTb] = useState<TBData>([]);
  const [is, setIs] = useState<ISData | null>(null);
  const [bs, setBs] = useState<BSData | null>(null);

  useEffect(() => {
    getTrialBalance().then(setTb);
    getIncomeStatement().then(setIs);
    getBalanceSheet().then(setBs);
  }, []);

  const grouped = groupByType(tb);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Bookkeeping</h1>
          <p className="mt-1 text-sm text-gray-500">
            General ledger, financial reports, and chart of accounts
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/billing/bookkeeping/journal"
            className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <FileText className="h-4 w-4" /> Journal
          </Link>
          <Link
            href="/billing/bookkeeping/accounts"
            className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <DollarSign className="h-4 w-4" /> Accounts
          </Link>
          <Link
            href="/billing/bookkeeping/printout"
            className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
          >
            <Printer className="h-4 w-4" /> Standard Printout
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-[#e2e8f0] bg-white p-1">
        {tabs.map((tab, i) => (
          <button
            key={tab}
            onClick={() => setActiveTab(i)}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === i
                ? "bg-[#c53030] text-white"
                : "text-gray-600 hover:text-[#1a1a2e]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Trial Balance */}
      {activeTab === 0 && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white">
          <div className="border-b border-[#e2e8f0] px-6 py-4">
            <h2 className="text-lg font-semibold text-[#1a1a2e]">Trial Balance</h2>
          </div>
          {tb.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-gray-500">No journal entries posted yet.</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  <th className="px-6 py-3">Account #</th>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3 text-right">Debits</th>
                  <th className="px-6 py-3 text-right">Credits</th>
                  <th className="px-6 py-3 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0]">
                {grouped.map((group) => (
                  <>
                    <tr key={group.type} className="bg-gray-50/50">
                      <td colSpan={5} className="px-6 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {group.label}
                      </td>
                    </tr>
                    {group.rows.map((row) => (
                      <tr key={row.id} className="transition-colors hover:bg-gray-50">
                        <td className="px-6 py-3 text-sm text-gray-500">{row.accountNumber || "—"}</td>
                        <td className="px-6 py-3 text-sm font-medium text-[#1a1a2e]">{row.name}</td>
                        <td className="px-6 py-3 text-right text-sm text-gray-700">{row.debitTotal > 0 ? fmt(row.debitTotal) : "—"}</td>
                        <td className="px-6 py-3 text-right text-sm text-gray-700">{row.creditTotal > 0 ? fmt(row.creditTotal) : "—"}</td>
                        <td className="px-6 py-3 text-right text-sm font-medium text-[#1a1a2e]">{fmt(row.balance)}</td>
                      </tr>
                    ))}
                  </>
                ))}
                {/* Totals row */}
                <tr className="border-t-2 border-[#e2e8f0] bg-gray-50 font-semibold">
                  <td colSpan={2} className="px-6 py-3 text-sm text-[#1a1a2e]">Totals</td>
                  <td className="px-6 py-3 text-right text-sm text-[#1a1a2e]">{fmt(tb.reduce((s, r) => s + r.debitTotal, 0))}</td>
                  <td className="px-6 py-3 text-right text-sm text-[#1a1a2e]">{fmt(tb.reduce((s, r) => s + r.creditTotal, 0))}</td>
                  <td className="px-6 py-3 text-right text-sm text-[#1a1a2e]">{fmt(tb.reduce((s, r) => s + r.balance, 0))}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Income Statement */}
      {activeTab === 1 && is && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white">
          <div className="border-b border-[#e2e8f0] px-6 py-4">
            <h2 className="text-lg font-semibold text-[#1a1a2e]">Income Statement</h2>
          </div>
          <div className="p-6 space-y-6">
            <section>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">Revenue</h3>
              {is.revenue.length === 0 ? (
                <p className="text-sm text-gray-400">No revenue recorded.</p>
              ) : (
                <div className="space-y-1">
                  {is.revenue.map((r) => (
                    <div key={r.accountName} className="flex justify-between text-sm">
                      <span className="text-[#1a1a2e]">{r.accountName}</span>
                      <span className="font-medium text-[#1a1a2e]">${r.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Revenue</span>
                <span>${is.totalRevenue.toFixed(2)}</span>
              </div>
            </section>

            <section>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">Expenses</h3>
              {is.expenses.length === 0 ? (
                <p className="text-sm text-gray-400">No expenses recorded.</p>
              ) : (
                <div className="space-y-1">
                  {is.expenses.map((e) => (
                    <div key={e.accountName} className="flex justify-between text-sm">
                      <span className="text-[#1a1a2e]">{e.accountName}</span>
                      <span className="font-medium text-[#1a1a2e]">${e.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Expenses</span>
                <span>${is.totalExpenses.toFixed(2)}</span>
              </div>
            </section>

            <div className="flex justify-between border-t-2 border-[#1a1a2e] pt-3 text-base font-bold text-[#1a1a2e]">
              <span>Net Income</span>
              <span className={is.netIncome < 0 ? "text-[#c53030]" : "text-green-600"}>
                ${is.netIncome.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Balance Sheet */}
      {activeTab === 2 && bs && (
        <div className="rounded-xl border border-[#e2e8f0] bg-white">
          <div className="border-b border-[#e2e8f0] px-6 py-4">
            <h2 className="text-lg font-semibold text-[#1a1a2e]">Balance Sheet</h2>
          </div>
          <div className="p-6 space-y-6">
            <section>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">Assets</h3>
              {bs.assets.length === 0 ? (
                <p className="text-sm text-gray-400">No assets.</p>
              ) : (
                <div className="space-y-1">
                  {bs.assets.map((a) => (
                    <div key={a.id} className="flex justify-between text-sm">
                      <span className="text-[#1a1a2e]">{a.name}</span>
                      <span className="font-medium text-[#1a1a2e]">${a.balance.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Assets</span>
                <span>${bs.totalAssets.toFixed(2)}</span>
              </div>
            </section>

            <section>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">Liabilities</h3>
              {bs.liabilities.length === 0 ? (
                <p className="text-sm text-gray-400">No liabilities.</p>
              ) : (
                <div className="space-y-1">
                  {bs.liabilities.map((l) => (
                    <div key={l.id} className="flex justify-between text-sm">
                      <span className="text-[#1a1a2e]">{l.name}</span>
                      <span className="font-medium text-[#1a1a2e]">${l.balance.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Liabilities</span>
                <span>${bs.totalLiabilities.toFixed(2)}</span>
              </div>
            </section>

            <section>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">Equity</h3>
              {bs.equity.length === 0 ? (
                <p className="text-sm text-gray-400">No equity accounts.</p>
              ) : (
                <div className="space-y-1">
                  {bs.equity.map((e) => (
                    <div key={e.id} className="flex justify-between text-sm">
                      <span className="text-[#1a1a2e]">{e.name}</span>
                      <span className="font-medium text-[#1a1a2e]">${e.balance.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Equity</span>
                <span>${bs.totalEquity.toFixed(2)}</span>
              </div>
            </section>

            <div className="flex justify-between border-t-2 border-[#1a1a2e] pt-3 text-base font-bold text-[#1a1a2e]">
              <span>Total Liabilities & Equity</span>
              <span>${(bs.totalLiabilities + bs.totalEquity).toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
