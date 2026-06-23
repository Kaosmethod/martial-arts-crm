import { redirect } from "next/navigation";
import Link from "next/link";
import { getStudentSession } from "@/lib/student-auth";
import { prisma } from "@/lib/prisma";
import {
  Award,
  Calendar,
  Swords,
  FileText,
  CreditCard,
  LogOut,
} from "lucide-react";

const beltColors: Record<string, string> = {
  white: "text-gray-300",
  blue: "text-blue-500",
  purple: "text-purple-500",
  brown: "text-amber-700",
  black: "text-gray-900",
  red: "text-red-600",
};

const beltBgColors: Record<string, string> = {
  white: "bg-gray-100",
  blue: "bg-blue-500",
  purple: "bg-purple-500",
  brown: "bg-amber-700",
  black: "bg-gray-900",
  red: "bg-red-600",
};

const beltLabels: Record<string, string> = {
  white: "White",
  blue: "Blue",
  purple: "Purple",
  brown: "Brown",
  black: "Black",
  red: "Red",
};

export default async function StudentDashboardPage() {
  const session = await getStudentSession();
  if (!session) redirect("/student-portal/login");

  const student = await prisma.student.findUnique({
    where: { id: session.id },
    include: {
      school: { include: { branding: true } },
      beltHistory: { orderBy: { promotedAt: "asc" } },
      waivers: true,
      competitions: { orderBy: { date: "desc" } },
      memberships: {
        include: { membershipType: true },
        orderBy: { startDate: "desc" },
      },
      invoices: {
        orderBy: { createdAt: "desc" },
        take: 5,
      },
      _count: { select: { attendance: true } },
    },
  });

  if (!student) redirect("/student-portal/login");

  const currentRank = student.beltHistory[student.beltHistory.length - 1];
  const now = new Date();

  const studentPrograms = await prisma.studentProgram.findMany({
    where: { studentId: student.id },
    select: { programId: true },
  });
  const programIds = studentPrograms.map((sp) => sp.programId);

  const upcomingClasses = await prisma.class.findMany({
    where: {
      programId: { in: programIds },
      program: { schoolId: student.schoolId },
      date: { gte: now },
      isCancelled: false,
    },
    include: {
      program: true,
      instructor: { select: { name: true } },
    },
    orderBy: { date: "asc" },
    take: 5,
  });

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-8">
        <div className="flex items-center gap-6">
          {student.photo ? (
            <img src={student.photo} alt="Student" className="h-16 w-16 rounded-full object-cover" />
          ) : student.school.branding?.logoUrl ? (
            <img src={student.school.branding.logoUrl} alt={student.school.name} className="h-16 w-16 rounded-full object-cover" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1a1a2e] text-2xl font-bold text-white">
              {student.firstName[0]}
              {student.lastName[0]}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              {student.school.branding?.logoUrl && (
                <h2 className="text-sm font-medium text-gray-500">{student.school.name}</h2>
              )}
            </div>
            <h1 className="text-2xl font-bold text-[#1a1a2e]">
              {student.firstName} {student.lastName}
            </h1>
            {currentRank && (
              <p className="mt-1 flex items-center gap-2 text-lg font-semibold">
                <span className={beltColors[currentRank.rank] || ""}>
                  {beltLabels[currentRank.rank] ||
                    currentRank.rank.charAt(0).toUpperCase() +
                      currentRank.rank.slice(1)}
                </span>
                <span className="text-sm text-gray-400">
                  {currentRank.discipline.toUpperCase()}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[#e2e8f0] pt-6">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Classes Attended
            </dt>
            <dd className="mt-1 text-lg font-semibold text-[#1a1a2e]">
              {student._count.attendance}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Competitions
            </dt>
            <dd className="mt-1 text-lg font-semibold text-[#1a1a2e]">
              {student.competitions.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Current Rank
            </dt>
            <dd className="mt-1 text-lg font-semibold text-[#1a1a2e]">
              {currentRank
                ? beltLabels[currentRank.rank] ||
                  currentRank.rank.charAt(0).toUpperCase() +
                    currentRank.rank.slice(1)
                : "Unranked"}
            </dd>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <Award className="h-5 w-5 text-[#c53030]" /> Belt Progression
          </h2>
          <div className="mt-4 space-y-3">
            {student.beltHistory.length === 0 ? (
              <p className="text-sm text-gray-400">
                No promotions recorded yet.
              </p>
            ) : (
              student.beltHistory.map((promotion) => (
                <div
                  key={promotion.id}
                  className="flex items-center gap-4 rounded-lg border border-[#e2e8f0] p-3"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      beltBgColors[promotion.rank] || "bg-gray-100"
                    }`}
                  >
                    <span
                      className={`text-sm font-bold ${
                        promotion.rank === "white"
                          ? "text-gray-400"
                          : "text-white"
                      }`}
                    >
                      {promotion.rank.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1a1a2e]">
                      {beltLabels[promotion.rank] ||
                        promotion.rank.charAt(0).toUpperCase() +
                          promotion.rank.slice(1)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {promotion.discipline.toUpperCase()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">
                      {promotion.promotedAt.toLocaleDateString()}
                    </p>
                    {promotion.promotedBy && (
                      <p className="text-xs text-gray-400">
                        by {promotion.promotedBy}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <Calendar className="h-5 w-5 text-[#c53030]" /> Upcoming Classes
          </h2>
          <div className="mt-4 space-y-3">
            {upcomingClasses.length === 0 ? (
              <p className="text-sm text-gray-400">
                No upcoming classes scheduled.
              </p>
            ) : (
              upcomingClasses.map((cls) => (
                <div
                  key={cls.id}
                  className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">
                      {cls.program.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {cls.date.toLocaleDateString()} ·{" "}
                      {cls.date.toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                    {cls.instructor && (
                      <p className="text-xs text-gray-400">
                        {cls.instructor.name}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <Swords className="h-5 w-5 text-[#c53030]" /> Competition Record
          </h2>
          {student.competitions.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">
              No competitions recorded.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {student.competitions.map((comp) => (
                <div
                  key={comp.id}
                  className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">
                      {comp.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {comp.division && `${comp.division} · `}
                      {comp.date.toLocaleDateString()}
                    </p>
                  </div>
                  {comp.placement && (
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        comp.placement === "gold"
                          ? "bg-yellow-50 text-yellow-700"
                          : comp.placement === "silver"
                            ? "bg-gray-50 text-gray-600"
                            : comp.placement === "bronze"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      {comp.placement}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <FileText className="h-5 w-5 text-[#c53030]" /> Waivers & Documents
          </h2>
          {student.waivers.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">
              No documents on file.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {student.waivers.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">
                      {w.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {w.signedAt
                        ? `Signed ${w.signedAt.toLocaleDateString()}`
                        : "Not signed"}
                    </p>
                  </div>
                  {w.expiresAt && new Date(w.expiresAt) < new Date() ? (
                    <span className="inline-flex rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                      Expired
                    </span>
                  ) : w.signedAt ? (
                    <span className="inline-flex rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                      Active
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <CreditCard className="h-5 w-5 text-[#c53030]" /> Recent Invoices
          </h2>
          {student.invoices.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">No invoices yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {student.invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-3">
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">{inv.description || "Invoice"}</p>
                    <p className="text-xs text-gray-500">Due {inv.dueDate.toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-[#1a1a2e]">${inv.amount.toFixed(2)}</p>
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      inv.status === "paid" ? "bg-green-50 text-green-700" :
                      inv.status === "pending" ? "bg-yellow-50 text-yellow-700" :
                      inv.status === "overdue" ? "bg-red-50 text-red-700" :
                      "bg-gray-50 text-gray-500"
                    }`}>{inv.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <a href="/student-portal/payments" className="mt-3 inline-flex text-sm font-medium text-[#c53030] hover:text-[#9b2c2c]">
            View all invoices & make a payment →
          </a>
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <CreditCard className="h-5 w-5 text-[#c53030]" /> Membership
          </h2>
          {student.memberships.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">
              No active membership.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {student.memberships.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">
                      {m.membershipType.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      ${m.membershipType.price}/
                      {m.membershipType.billingCycle === "annual"
                        ? "yr"
                        : "mo"}{" "}
                      · Started {m.startDate.toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      m.status === "active"
                        ? "bg-green-50 text-green-700"
                        : m.status === "paused"
                          ? "bg-yellow-50 text-yellow-700"
                          : "bg-gray-50 text-gray-500"
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center border-t border-[#e2e8f0] pt-6">
        <Link
          href="/student-portal/login"
          className="flex items-center gap-2 rounded-lg bg-[#1a1a2e] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2a2a4a]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Link>
      </div>
    </div>
  );
}
