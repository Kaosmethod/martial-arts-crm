import { requireBookkeeper } from "@/lib/actions/bookkeeper-auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { bookkeeperLogout } from "@/lib/actions/bookkeeper-auth";

function fmt(n: number) {
  return n < 0 ? `(${Math.abs(n).toFixed(2)})` : n.toFixed(2);
}

export default async function BookkeeperDashboardPage() {
  const bookkeeper = await requireBookkeeper();
  const schoolId = bookkeeper.school.id;

  const accounts = await prisma.chartOfAccount.findMany({
    where: { schoolId, isActive: true },
    include: {
      journalLines: {
        include: { journalEntry: true },
        where: { journalEntry: { schoolId } },
      },
    },
    orderBy: [{ type: "asc" }, { accountNumber: "asc" }],
  });

  const trialBalance = accounts.map((acct) => {
    const debitTotal = acct.journalLines
      .filter((l) => l.type === "debit")
      .reduce((s, l) => s + l.amount, 0);
    const creditTotal = acct.journalLines
      .filter((l) => l.type === "credit")
      .reduce((s, l) => s + l.amount, 0);

    let balance = debitTotal - creditTotal;
    if (acct.type === "liability" || acct.type === "equity" || acct.type === "revenue") {
      balance = creditTotal - debitTotal;
    }

    return {
      id: acct.id,
      accountNumber: acct.accountNumber,
      name: acct.name,
      type: acct.type,
      debitTotal,
      creditTotal,
      balance,
    };
  });

  const revenue = trialBalance.filter((a) => a.type === "revenue");
  const expenses = trialBalance.filter((a) => a.type === "expense");
  const assets = trialBalance.filter((a) => a.type === "asset");
  const liabilities = trialBalance.filter((a) => a.type === "liability");
  const equity = trialBalance.filter((a) => a.type === "equity");

  const totalRevenue = revenue.reduce((s, a) => s + a.balance, 0);
  const totalExpenses = expenses.reduce((s, a) => s + a.balance, 0);
  const netIncome = totalRevenue - totalExpenses;

  const totalAssets = assets.reduce((s, a) => s + a.balance, 0);
  const totalLiabilities = liabilities.reduce((s, a) => s + a.balance, 0);
  const totalEquity = equity.reduce((s, a) => s + a.balance, 0);

  const typeLabels: Record<string, string> = {
    asset: "Assets",
    liability: "Liabilities",
    equity: "Equity",
    revenue: "Revenue",
    expense: "Expenses",
  };

  const typeOrder = ["asset", "liability", "equity", "revenue", "expense"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">
            Bookkeeping Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {bookkeeper.school.name} — {bookkeeper.name}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/bookkeeper/dashboard"
            className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
          >
            Print Report
          </Link>
          <form action={bookkeeperLogout}>
            <button
              type="submit"
              className="rounded-lg border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              Logout
            </button>
          </form>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="mb-1 text-lg font-semibold text-[#1a1a2e]">
            Trial Balance
          </h2>
          <p className="mb-4 text-xs text-gray-400">
            {trialBalance.length} accounts
          </p>
          {trialBalance.length === 0 ? (
            <p className="text-sm text-gray-400">No accounts yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  <th className="pb-2 pr-3">Account</th>
                  <th className="pb-2 pr-3 text-right">Debit</th>
                  <th className="pb-2 text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0]">
                {typeOrder
                  .filter((t) => trialBalance.some((a) => a.type === t))
                  .map((type) => (
                    <>
                      <tr key={type}>
                        <td
                          colSpan={3}
                          className="py-2 text-xs font-semibold uppercase tracking-wider text-gray-400"
                        >
                          {typeLabels[type]}
                        </td>
                      </tr>
                      {trialBalance
                        .filter((a) => a.type === type)
                        .map((acct) => (
                          <tr key={acct.id}>
                            <td className="py-1.5 pr-3 text-[#1a1a2e]">
                              {acct.name}
                            </td>
                            <td className="py-1.5 pr-3 text-right text-gray-600">
                              {acct.debitTotal > 0 ? `$${fmt(acct.debitTotal)}` : "—"}
                            </td>
                            <td className="py-1.5 text-right text-gray-600">
                              {acct.creditTotal > 0 ? `$${fmt(acct.creditTotal)}` : "—"}
                            </td>
                          </tr>
                        ))}
                    </>
                  ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#e2e8f0] font-semibold text-[#1a1a2e]">
                  <td className="py-2 pr-3">Totals</td>
                  <td className="py-2 pr-3 text-right">
                    ${fmt(trialBalance.reduce((s, a) => s + a.debitTotal, 0))}
                  </td>
                  <td className="py-2 text-right">
                    ${fmt(trialBalance.reduce((s, a) => s + a.creditTotal, 0))}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="mb-1 text-lg font-semibold text-[#1a1a2e]">
            Profit & Loss
          </h2>
          <p className="mb-4 text-xs text-gray-400">Income Statement Summary</p>
          <div className="space-y-4">
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                Revenue
              </h3>
              {revenue.length === 0 ? (
                <p className="text-sm text-gray-400">No revenue.</p>
              ) : (
                <div className="space-y-1">
                  {revenue.map((r) => (
                    <div
                      key={r.id}
                      className="flex justify-between text-sm"
                    >
                      <span className="text-[#1a1a2e]">{r.name}</span>
                      <span className="font-medium text-[#1a1a2e]">
                        ${r.balance.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Revenue</span>
                <span>${totalRevenue.toFixed(2)}</span>
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                Expenses
              </h3>
              {expenses.length === 0 ? (
                <p className="text-sm text-gray-400">No expenses.</p>
              ) : (
                <div className="space-y-1">
                  {expenses.map((e) => (
                    <div
                      key={e.id}
                      className="flex justify-between text-sm"
                    >
                      <span className="text-[#1a1a2e]">{e.name}</span>
                      <span className="font-medium text-[#1a1a2e]">
                        ${e.balance.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Expenses</span>
                <span>${totalExpenses.toFixed(2)}</span>
              </div>
            </section>

            <div className="flex justify-between border-t-2 border-[#1a1a2e] pt-3 text-base font-bold text-[#1a1a2e]">
              <span>Net Income</span>
              <span
                className={
                  netIncome < 0 ? "text-[#c53030]" : "text-green-600"
                }
              >
                ${netIncome.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="mb-1 text-lg font-semibold text-[#1a1a2e]">
            Balance Sheet
          </h2>
          <p className="mb-4 text-xs text-gray-400">Financial Position</p>
          <div className="space-y-4">
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                Assets
              </h3>
              {assets.length === 0 ? (
                <p className="text-sm text-gray-400">No assets.</p>
              ) : (
                <div className="space-y-1">
                  {assets.map((a) => (
                    <div
                      key={a.id}
                      className="flex justify-between text-sm"
                    >
                      <span className="text-[#1a1a2e]">{a.name}</span>
                      <span className="font-medium text-[#1a1a2e]">
                        ${a.balance.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Assets</span>
                <span>${totalAssets.toFixed(2)}</span>
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                Liabilities
              </h3>
              {liabilities.length === 0 ? (
                <p className="text-sm text-gray-400">No liabilities.</p>
              ) : (
                <div className="space-y-1">
                  {liabilities.map((l) => (
                    <div
                      key={l.id}
                      className="flex justify-between text-sm"
                    >
                      <span className="text-[#1a1a2e]">{l.name}</span>
                      <span className="font-medium text-[#1a1a2e]">
                        ${l.balance.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Liabilities</span>
                <span>${totalLiabilities.toFixed(2)}</span>
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                Equity
              </h3>
              {equity.length === 0 ? (
                <p className="text-sm text-gray-400">No equity.</p>
              ) : (
                <div className="space-y-1">
                  {equity.map((e) => (
                    <div
                      key={e.id}
                      className="flex justify-between text-sm"
                    >
                      <span className="text-[#1a1a2e]">{e.name}</span>
                      <span className="font-medium text-[#1a1a2e]">
                        ${e.balance.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-[#e2e8f0] pt-2 text-sm font-semibold text-[#1a1a2e]">
                <span>Total Equity</span>
                <span>${totalEquity.toFixed(2)}</span>
              </div>
            </section>

            <div className="flex justify-between border-t-2 border-[#1a1a2e] pt-3 text-base font-bold text-[#1a1a2e]">
              <span>Liabilities & Equity</span>
              <span>${(totalLiabilities + totalEquity).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 border-t border-[#e2e8f0] pt-6">
        <Link
          href="/bookkeeper/journal"
          className="rounded-lg border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          Journal
        </Link>
        <Link
          href="/bookkeeper/accounts"
          className="rounded-lg border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          Chart of Accounts
        </Link>
      </div>
    </div>
  );
}
