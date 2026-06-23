"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const accountSchema = z.object({
  accountNumber: z.string().optional(),
  name: z.string().min(1),
  type: z.enum(["asset", "liability", "equity", "revenue", "expense"]),
  subtype: z.string().optional(),
});

const journalEntrySchema = z.object({
  entryDate: z.string().min(1),
  description: z.string().min(1),
  lines: z.array(z.object({
    accountId: z.string().min(1),
    amount: z.coerce.number().positive(),
    type: z.enum(["debit", "credit"]),
    description: z.string().optional(),
  })).refine((lines) => {
    const debitSum = lines.filter((l) => l.type === "debit").reduce((s, l) => s + l.amount, 0);
    const creditSum = lines.filter((l) => l.type === "credit").reduce((s, l) => s + l.amount, 0);
    return Math.abs(debitSum - creditSum) < 0.001;
  }, "Debits must equal credits"),
});

export async function getChartOfAccounts() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.chartOfAccount.findMany({
    where: { schoolId: session.user.schoolId },
    orderBy: [{ type: "asc" }, { accountNumber: "asc" }],
  });
}

export async function createAccount(data: z.infer<typeof accountSchema>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = accountSchema.parse(data);
  const account = await prisma.chartOfAccount.create({
    data: { ...parsed, schoolId: session.user.schoolId },
  });

  revalidatePath("/billing/bookkeeping");
  return account;
}

export async function getJournalEntries(page = 0, pageSize = 50) {
  const session = await auth();
  if (!session?.user?.schoolId) return { entries: [], total: 0 };

  const [entries, total] = await Promise.all([
    prisma.journalEntry.findMany({
      where: { schoolId: session.user.schoolId },
      include: {
        lines: {
          include: { account: true },
        },
      },
      orderBy: { entryDate: "desc" },
      skip: page * pageSize,
      take: pageSize,
    }),
    prisma.journalEntry.count({
      where: { schoolId: session.user.schoolId },
    }),
  ]);

  return { entries, total };
}

export async function createJournalEntry(data: z.infer<typeof journalEntrySchema>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = journalEntrySchema.parse(data);
  const entry = await prisma.journalEntry.create({
    data: {
      schoolId: session.user.schoolId,
      entryDate: new Date(parsed.entryDate),
      description: parsed.description,
      lines: {
        create: parsed.lines.map((l) => ({
          accountId: l.accountId,
          amount: l.amount,
          type: l.type,
          description: l.description,
        })),
      },
    },
  });

  revalidatePath("/billing/bookkeeping");
  return entry;
}

export async function getTrialBalance() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const accounts = await prisma.chartOfAccount.findMany({
    where: { schoolId: session.user.schoolId, isActive: true },
    include: {
      journalLines: {
        include: { journalEntry: true },
        where: { journalEntry: { schoolId: session.user.schoolId } },
      },
    },
    orderBy: [{ type: "asc" }, { accountNumber: "asc" }],
  });

  return accounts.map((acct) => {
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
}

export async function getIncomeStatement(startDate?: Date, endDate?: Date) {
  const session = await auth();
  if (!session?.user?.schoolId) return { revenue: [], expenses: [], totalRevenue: 0, totalExpenses: 0, netIncome: 0 };

  const where: any = { schoolId: session.user.schoolId };
  if (startDate || endDate) {
    where.entryDate = {};
    if (startDate) where.entryDate.gte = startDate;
    if (endDate) where.entryDate.lte = endDate;
  }

  const entries = await prisma.journalEntry.findMany({
    where,
    include: {
      lines: {
        include: { account: true },
      },
    },
  });

  const revenue: { accountName: string; amount: number }[] = [];
  const expenses: { accountName: string; amount: number }[] = [];
  let totalRevenue = 0;
  let totalExpenses = 0;

  const revenueAgg: Record<string, number> = {};
  const expenseAgg: Record<string, number> = {};

  for (const entry of entries) {
    for (const line of entry.lines) {
      if (line.account.type === "revenue") {
        revenueAgg[line.account.name] = (revenueAgg[line.account.name] || 0) + line.amount;
      } else if (line.account.type === "expense") {
        expenseAgg[line.account.name] = (expenseAgg[line.account.name] || 0) + line.amount;
      }
    }
  }

  for (const [name, amount] of Object.entries(revenueAgg)) {
    revenue.push({ accountName: name, amount });
    totalRevenue += amount;
  }
  for (const [name, amount] of Object.entries(expenseAgg)) {
    expenses.push({ accountName: name, amount });
    totalExpenses += amount;
  }

  return { revenue, expenses, totalRevenue, totalExpenses, netIncome: totalRevenue - totalExpenses };
}

export async function getBalanceSheet() {
  const session = await auth();
  if (!session?.user?.schoolId) return { assets: [], liabilities: [], equity: [], totalAssets: 0, totalLiabilities: 0, totalEquity: 0 };

  const trialBalance = await getTrialBalance();

  const assets = trialBalance.filter((a) => a.type === "asset");
  const liabilities = trialBalance.filter((a) => a.type === "liability");
  const equity = trialBalance.filter((a) => a.type === "equity" || a.type === "revenue");

  return {
    assets,
    liabilities,
    equity,
    totalAssets: assets.reduce((s, a) => s + a.balance, 0),
    totalLiabilities: liabilities.reduce((s, a) => s + a.balance, 0),
    totalEquity: equity.reduce((s, a) => s + a.balance, 0) - trialBalance.filter((a) => a.type === "expense").reduce((s, a) => s + a.balance, 0),
  };
}
