import { requireBookkeeper } from "@/lib/actions/bookkeeper-auth";
import { prisma } from "@/lib/prisma";

export default async function BookkeeperAccountsPage() {
  const bookkeeper = await requireBookkeeper();
  const accounts = await prisma.chartOfAccount.findMany({
    where: { schoolId: bookkeeper.school.id, isActive: true },
    orderBy: [{ type: "asc" }, { accountNumber: "asc" }],
  });

  const typeOrder = ["asset", "liability", "equity", "revenue", "expense"];
  const typeLabels: Record<string, string> = {
    asset: "Assets", liability: "Liabilities", equity: "Equity", revenue: "Revenue", expense: "Expenses",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#1a1a2e]">Chart of Accounts</h1>
      <p className="text-sm text-gray-500">{bookkeeper.school.name}</p>

      <div className="rounded-xl border border-[#e2e8f0] bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              <th className="px-6 py-3">Account #</th>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Type</th>
              <th className="px-6 py-3">Subtype</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0]">
            {typeOrder.map((type) => (
              <>
                <tr key={type} className="bg-gray-50/50">
                  <td colSpan={4} className="px-6 py-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    {typeLabels[type]}
                  </td>
                </tr>
                {accounts.filter((a) => a.type === type).map((acct) => (
                  <tr key={acct.id} className="transition-colors hover:bg-gray-50">
                    <td className="px-6 py-3 font-mono text-sm text-gray-500">{acct.accountNumber || "—"}</td>
                    <td className="px-6 py-3 font-medium text-[#1a1a2e]">{acct.name}</td>
                    <td className="px-6 py-3 text-sm capitalize text-gray-600">{acct.type}</td>
                    <td className="px-6 py-3 text-sm text-gray-500">{acct.subtype || "—"}</td>
                  </tr>
                ))}
              </>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
