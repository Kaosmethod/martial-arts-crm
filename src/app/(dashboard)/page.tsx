import {
  Users,
  Calendar,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  Award,
} from "lucide-react";

const stats = [
  { label: "Active Students", value: "0", icon: Users, change: "+0 this month" },
  { label: "Classes This Week", value: "0", icon: Calendar, change: "0 scheduled" },
  { label: "Revenue (MTD)", value: "$0", icon: TrendingUp, change: "0% vs last month" },
  { label: "Open Invoices", value: "0", icon: CreditCard, change: "$0 overdue" },
];

const recentActivity = [
  { type: "empty", message: "No recent activity yet. Start by adding students and scheduling classes." },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">Welcome to Martial CRM</p>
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
          {recentActivity.map((activity, i) => (
            <p key={i} className="mt-4 text-sm text-gray-500">{activity.message}</p>
          ))}
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#1a1a2e]">Quick Actions</h2>
          <div className="mt-4 grid gap-3">
            <a
              href="/students"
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
        <p className="mt-2 text-sm text-gray-500">
          Track your students&apos; rank advancement over time. Add belt promotions from the student profile.
        </p>
      </div>
    </div>
  );
}
