import { requireBookkeeper } from "@/lib/actions/bookkeeper-auth";
import { prisma } from "@/lib/prisma";

export default async function BookkeeperJournalPage() {
  const bookkeeper = await requireBookkeeper();
  const entries = await prisma.journalEntry.findMany({
    where: { schoolId: bookkeeper.school.id },
    include: {
      lines: {
        include: { account: true },
      },
    },
    orderBy: { entryDate: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#1a1a2e]">Journal Entries</h1>
      <p className="text-sm text-gray-500">{bookkeeper.school.name} — Last 100 entries</p>

      <div className="space-y-4">
        {entries.length === 0 ? (
          <div className="rounded-xl border border-[#e2e8f0] bg-white p-12 text-center">
            <p className="text-sm text-gray-400">No journal entries yet.</p>
          </div>
        ) : (
          entries.map((entry) => {
            const debitTotal = entry.lines.filter((l) => l.type === "debit").reduce((s, l) => s + l.amount, 0);
            const creditTotal = entry.lines.filter((l) => l.type === "credit").reduce((s, l) => s + l.amount, 0);

            return (
              <details key={entry.id} className="rounded-xl border border-[#e2e8f0] bg-white">
                <summary className="flex cursor-pointer items-center justify-between px-6 py-4 transition-colors hover:bg-gray-50">
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-500">{entry.entryDate.toLocaleDateString()}</span>
                    <span className="font-medium text-[#1a1a2e]">{entry.description}</span>
                    {entry.reference && (
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-500">{entry.reference}</span>
                    )}
                  </div>
                  <span className="text-sm font-medium text-[#1a1a2e]">${debitTotal.toFixed(2)}</span>
                </summary>
                <div className="border-t border-[#e2e8f0] px-6 py-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        <th className="pb-2 pr-4">Account</th>
                        <th className="pb-2 pr-4">Description</th>
                        <th className="pb-2 pr-4 text-right">Debit</th>
                        <th className="pb-2 text-right">Credit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {entry.lines.map((line) => (
                        <tr key={line.id}>
                          <td className="py-2 pr-4 font-medium text-[#1a1a2e]">{line.account.name}</td>
                          <td className="py-2 pr-4 text-gray-500">{line.description || "—"}</td>
                          <td className="py-2 pr-4 text-right text-gray-600">
                            {line.type === "debit" ? `$${line.amount.toFixed(2)}` : "—"}
                          </td>
                          <td className="py-2 text-right text-gray-600">
                            {line.type === "credit" ? `$${line.amount.toFixed(2)}` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-[#e2e8f0] font-semibold text-[#1a1a2e]">
                        <td className="py-2 pr-4">Totals</td>
                        <td className="py-2 pr-4" />
                        <td className="py-2 pr-4 text-right">${debitTotal.toFixed(2)}</td>
                        <td className="py-2 text-right">${creditTotal.toFixed(2)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </details>
            );
          })
        )}
      </div>
    </div>
  );
}
