import Link from "next/link";
import { getStudents } from "@/lib/actions/students";
import { Plus, Search, Users } from "lucide-react";

const beltColors: Record<string, string> = {
  white: "text-gray-300",
  blue: "text-blue-500",
  purple: "text-purple-500",
  brown: "text-amber-700",
  black: "text-gray-900",
  red: "text-red-600",
};

export default async function StudentsPage() {
  const students = await getStudents();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1a2e]">Students</h1>
          <p className="mt-1 text-sm text-gray-500">
            {students.length} student{students.length !== 1 ? "s" : ""} enrolled
          </p>
        </div>
        <Link
          href="/students/new"
          className="flex items-center gap-2 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c]"
        >
          <Plus className="h-4 w-4" />
          Add Student
        </Link>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          placeholder="Search students..."
          className="w-full rounded-lg border border-[#e2e8f0] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
        />
      </div>

      {students.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] bg-white py-16">
          <Users className="mb-4 h-12 w-12 text-gray-300" />
          <h3 className="text-lg font-medium text-[#1a1a2e]">No students yet</h3>
          <p className="mt-1 text-sm text-gray-500">Add your first student to get started.</p>
          <Link
            href="/students/new"
            className="mt-4 rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white hover:bg-[#9b2c2c]"
          >
            Add Student
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Rank</th>
                <th className="px-6 py-3">Contact</th>
                <th className="px-6 py-3">Membership</th>
                <th className="px-6 py-3">Attendance</th>
                <th className="px-6 py-3">Family</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {students.map((student) => {
                const latestBelt = student.beltHistory[0];
                const activeMembership = student.memberships.find((m) => m.status === "active");

                return (
                  <tr
                    key={student.id}
                    className="transition-colors hover:bg-gray-50"
                  >
                    <td className="px-6 py-4">
                      <Link
                        href={`/students/${student.id}`}
                        className="font-medium text-[#1a1a2e] hover:text-[#c53030]"
                      >
                        {student.firstName} {student.lastName}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      {latestBelt ? (
                        <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${beltColors[latestBelt.rank] || "text-gray-500"}`}>
                          <span className="h-2.5 w-2.5 rounded-full border border-current bg-current" />
                          {latestBelt.rank.charAt(0).toUpperCase() + latestBelt.rank.slice(1)} ({latestBelt.discipline.toUpperCase()})
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">No rank</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600">{student.email || "—"}</div>
                      <div className="text-xs text-gray-400">{student.phone || "—"}</div>
                    </td>
                    <td className="px-6 py-4">
                      {activeMembership ? (
                        <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                          {activeMembership.membershipType.name}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">None</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {student._count.attendance} classes
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {student.familyGroup ? (
                        <span className="text-xs text-gray-500">{student.familyGroup.name}</span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
