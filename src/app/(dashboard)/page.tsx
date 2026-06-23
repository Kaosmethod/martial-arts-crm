import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getEligibleStudents } from "@/lib/actions/belt-testing";
import { redirect } from "next/navigation";
import {
  Users,
  Calendar,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  Award,
} from "lucide-react";

export default async function DashboardPage() {
  const session = await auth();
  const schoolId = session?.user?.schoolId;

  if (schoolId) {
    const [school, beltCount] = await Promise.all([
      prisma.school.findUnique({ where: { id: schoolId }, select: { onboardingCompleted: true } }),
      prisma.schoolBelt.count({ where: { schoolId } }),
    ]);
    if (!school?.onboardingCompleted && beltCount === 0) redirect("/onboarding");
  }

  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [activeStudents, classesThisWeek, mtdRevenue, openInvoices, recentAttendance, promotionsThisMonth] =
    schoolId
      ? await Promise.all([
          prisma.student.count({ where: { schoolId, isActive: true } }),
          prisma.class.count({
            where: { program: { schoolId }, date: { gte: startOfWeek, lt: endOfWeek }, isCancelled: false },
          }),
          prisma.invoice.aggregate({
            where: { student: { schoolId }, status: "paid", paidAt: { gte: startOfMonth, lt: startOfNextMonth } },
            _sum: { amount: true },
          }),
          prisma.invoice.count({ where: { student: { schoolId }, status: "pending" } }),
          prisma.attendance.findMany({
            where: { student: { schoolId } },
            include: { student: true, class: { include: { program: true } } },
            orderBy: { checkInAt: "desc" },
            take: 5,
          }),
          prisma.beltProgression.count({
            where: { student: { schoolId }, promotedAt: { gte: startOfMonth, lt: startOfNextMonth } },
          }),
        ])
      : [0, 0, { _sum: { amount: 0 } }, 0, [], 0];

  const disciplines = ["bjj", "muay-thai", "karate", "tkd", "judo"];
  let eligibleForTesting = 0;
  if (schoolId) {
    const results = await Promise.all(disciplines.map((d) => getEligibleStudents(d)));
    eligibleForTesting = results.reduce((sum, arr) => sum + arr.length, 0);
  }

  const stats = [
    { label: "Active Students", value: String(activeStudents), icon: Users, change: "Currently active" },
    { label: "Classes This Week", value: String(classesThisWeek), icon: Calendar, change: "Scheduled this week" },
    { label: "Revenue (MTD)", value: `$${mtdRevenue._sum.amount ?? 0}`, icon: TrendingUp, change: "Month to date" },
    { label: "Open Invoices", value: String(openInvoices), icon: CreditCard, change: "Pending payment" },
  ];

  const recentActivity = recentAttendance.length > 0
    ? recentAttendance.map((a) => ({
        type: "attendance" as const,
        message: `${a.student.firstName} ${a.student.lastName} checked in — ${a.class?.program?.name || "Class"}`,
        time: a.checkInAt,
      }))
    : [{ type: "empty" as const, message: "No recent activity yet. Start by adding students and scheduling classes." }];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">Welcome to MAS</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-[#e2e8f0] bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">{stat.label}</span>
              <stat.icon className="h-5 w-5 text-[#c53030]" />
            </div>
            <p className="mt-3 text-3xl font-bold text-[#1a1a2e]">{stat.value}</p>
            <p className="mt-1 text-xs text-gray-400">{stat.change}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#1a1a2e]">Recent Activity</h2>
          {recentActivity.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">No recent activity yet. Start by adding students and scheduling classes.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {recentActivity.map((activity, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
                    <Users className="h-4 w-4 text-gray-500" />
                  </div>
                  <p className="text-sm text-gray-700">{activity.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#1a1a2e]">Quick Actions</h2>
          <div className="mt-4 grid gap-3">
            <a
              href="/students/new"
              className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3 text-sm font-medium text-[#1a1a2e] transition-colors hover:bg-gray-50"
            >
              <Users className="h-5 w-5 text-[#c53030]" />
              Add a Student
            </a>
            <a
              href="/scheduling"
              className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3 text-sm font-medium text-[#1a1a2e] transition-colors hover:bg-gray-50"
            >
              <Calendar className="h-5 w-5 text-[#c53030]" />
              Schedule a Class
            </a>
            <a
              href="/marketing"
              className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3 text-sm font-medium text-[#1a1a2e] transition-colors hover:bg-gray-50"
            >
              <Award className="h-5 w-5 text-[#c53030]" />
              View Referral Program
            </a>
          </div>
        </div>
      </div>

      {/* Belt Progression Preview */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
        <h2 className="text-lg font-semibold text-[#1a1a2e]">Belt Progression Overview</h2>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#e2e8f0] p-4">
            <p className="text-2xl font-bold text-[#1a1a2e]">{promotionsThisMonth}</p>
            <p className="text-sm text-gray-500">Promotions This Month</p>
          </div>
          <div className="rounded-lg border border-[#e2e8f0] p-4">
            <p className="text-2xl font-bold text-[#1a1a2e]">{eligibleForTesting}</p>
            <p className="text-sm text-gray-500">Eligible for Testing</p>
          </div>
        </div>
      </div>
    </div>
  );
}
