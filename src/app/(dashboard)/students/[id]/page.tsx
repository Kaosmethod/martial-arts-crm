import Link from "next/link";
import { notFound } from "next/navigation";
import { getStudent } from "@/lib/actions/students";
import { auth } from "@/lib/auth";
import { ArrowLeft, Mail, Phone, AlertTriangle, Award, Users, FileText, Swords, CreditCard, StickyNote, ClipboardList, Activity, ScrollText } from "lucide-react";
import FitnessSection from "@/components/FitnessSection";
import { PromoteButton } from "@/components/PromoteButton";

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
  blue: "bg-blue-100",
  purple: "bg-purple-100",
  brown: "bg-amber-100",
  black: "bg-gray-200",
  red: "bg-red-100",
};

function safeParseMedicalFlags(val: string | null): string[] {
  if (!val) return [];
  try { return JSON.parse(val); } catch { return [val]; }
}

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const student = await getStudent(id);

  if (!student) notFound();

  const medicalFlags = safeParseMedicalFlags(student.medicalFlags);
  const beltsList = ("belts" in student && Array.isArray((student as any).belts)) ? (student as any).belts : [];
  const disciplines = [...new Set(beltsList.map((b: any) => b.discipline))] as string[];

  return (
    <div className="space-y-8">
      <Link href="/students" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#c53030]">
        <ArrowLeft className="h-4 w-4" /> Back to Students
      </Link>

      {/* Header Card */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-8">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1a1a2e] text-2xl font-bold text-white">
              {student.firstName[0]}{student.lastName[0]}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1a1a2e]">{student.firstName} {student.lastName}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                {student.email && (
                  <span className="flex items-center gap-1 text-sm text-gray-500">
                    <Mail className="h-3.5 w-3.5" /> {student.email}
                  </span>
                )}
                {student.phone && (
                  <span className="flex items-center gap-1 text-sm text-gray-500">
                    <Phone className="h-3.5 w-3.5" /> {student.phone}
                  </span>
                )}
                <span className="text-sm text-gray-400">Joined {student.joinDate.toLocaleDateString()}</span>
              </div>
            </div>
          </div>
          <Link
            href={`/students/${id}/edit`}
            className="rounded-lg border border-[#e2e8f0] px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Edit
          </Link>
        </div>

        {/* Medical Flags */}
        {medicalFlags.length > 0 && (
          <div className="mt-6 flex items-start gap-3 rounded-lg bg-red-50 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-red-500" />
            <div>
              <p className="text-sm font-medium text-red-800">Medical Flags</p>
              <p className="mt-0.5 text-sm text-red-600">{medicalFlags.join(", ")}</p>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="mt-6 grid grid-cols-4 gap-4 border-t border-[#e2e8f0] pt-6">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">Current Rank</dt>
            <dd className="mt-1 text-lg font-semibold text-[#1a1a2e]">
              {student.beltHistory[0] ? (
                <span className={beltColors[student.beltHistory[0].rank] || ""}>
                  {student.beltHistory[0].rank.charAt(0).toUpperCase() + student.beltHistory[0].rank.slice(1)}
                </span>
              ) : "Unranked"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">Discipline</dt>
            <dd className="mt-1 text-lg font-semibold text-[#1a1a2e]">
              {student.beltHistory[0]?.discipline.toUpperCase() || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">Classes Attended</dt>
            <dd className="mt-1 text-lg font-semibold text-[#1a1a2e]">{student._count.attendance}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">Family</dt>
            <dd className="mt-1 text-lg font-semibold text-[#1a1a2e]">
              {student.familyGroup ? student.familyGroup.members.length : "—"}
            </dd>
          </div>
        </div>

        {student.notes && (
          <div className="mt-4 rounded-lg bg-gray-50 p-4">
            <p className="text-sm text-gray-600">{student.notes}</p>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-[#e2e8f0] pb-2">
        <span className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium text-white">Profile</span>
        <Link
          href={`/students/${id}/curriculum`}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100"
        >
          Curriculum
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Belt Progression */}
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
              <Award className="h-5 w-5 text-[#c53030]" /> Belt Progression
            </h2>
            <PromoteButton studentId={id} belts={beltsList} disciplines={disciplines} />
          </div>
          <div className="mt-4 space-y-3">
            {student.beltHistory.length === 0 ? (
              <p className="text-sm text-gray-400">No promotions recorded yet.</p>
            ) : (
              student.beltHistory.map((promotion) => (
                <div key={promotion.id} className="flex items-center gap-4 rounded-lg border border-[#e2e8f0] p-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full ${beltBgColors[promotion.rank] || "bg-gray-100"}`}>
                    <span className={`text-sm font-bold ${beltColors[promotion.rank] || ""}`}>
                      {promotion.rank.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1a1a2e]">
                      {promotion.rank.charAt(0).toUpperCase() + promotion.rank.slice(1)} Belt
                    </p>
                    <p className="text-xs text-gray-500">{promotion.discipline.toUpperCase()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">{promotion.promotedAt.toLocaleDateString()}</p>
                    {promotion.promotedBy && (
                      <p className="text-xs text-gray-400">by {promotion.promotedBy}</p>
                    )}
                  </div>
                </div>
              ))
            )}
            {student.beltHistory.length > 0 && (
              <div className="mt-2">
                <Link
                  href={`/students/${id}/curriculum`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#c53030] hover:underline"
                >
                  <ClipboardList className="h-4 w-4" /> View Curriculum
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Family Members */}
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <Users className="h-5 w-5 text-[#c53030]" /> Family / Household
          </h2>
          {student.familyGroup ? (
            <div className="mt-4 space-y-3">
              <p className="text-xs font-medium text-gray-500">{student.familyGroup.name}</p>
              {student.familyGroup.members
                .filter((m) => m.id !== student.id)
                .map((member) => (
                  <Link
                    key={member.id}
                    href={`/students/${member.id}`}
                    className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] p-3 transition-colors hover:bg-gray-50"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-sm font-medium text-gray-600">
                      {member.firstName[0]}{member.lastName[0]}
                    </div>
                    <span className="text-sm font-medium text-[#1a1a2e]">{member.firstName} {member.lastName}</span>
                  </Link>
                ))}
              {student.familyGroup.members.length === 1 && (
                <p className="text-sm text-gray-400">No other family members linked.</p>
              )}
            </div>
          ) : (
            <p className="mt-4 text-sm text-gray-400">Not linked to any family group.</p>
          )}
        </div>

        {/* Memberships */}
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <CreditCard className="h-5 w-5 text-[#c53030]" /> Membership
          </h2>
          {student.memberships.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">No active membership.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {student.memberships.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-3">
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">{m.membershipType.name}</p>
                    <p className="text-xs text-gray-500">
                      ${m.membershipType.price}/{m.membershipType.billingCycle === "annual" ? "yr" : "mo"} &middot; Started {m.startDate.toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    m.status === "active" ? "bg-green-50 text-green-700" :
                    m.status === "paused" ? "bg-yellow-50 text-yellow-700" :
                    "bg-gray-50 text-gray-500"
                  }`}>
                    {m.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Competitions */}
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <Swords className="h-5 w-5 text-[#c53030]" /> Competition Record
          </h2>
          {student.competitions.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">No competitions recorded.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {student.competitions.map((comp) => (
                <div key={comp.id} className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-3">
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">{comp.name}</p>
                    <p className="text-xs text-gray-500">
                      {comp.division && `${comp.division} · `}{comp.date.toLocaleDateString()}
                    </p>
                  </div>
                  {comp.placement && (
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      comp.placement === "gold" ? "bg-yellow-50 text-yellow-700" :
                      comp.placement === "silver" ? "bg-gray-50 text-gray-600" :
                      comp.placement === "bronze" ? "bg-amber-50 text-amber-700" :
                      "bg-blue-50 text-blue-700"
                    }`}>
                      {comp.placement}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fitness Benchmarking */}
        <FitnessSection studentId={id} initialBenchmarks={{}} />

        {/* Waivers */}
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <FileText className="h-5 w-5 text-[#c53030]" /> Waivers & Documents
          </h2>
          {student.waivers.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">No documents on file.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {student.waivers.map((w) => (
                <div key={w.id} className="flex items-center justify-between rounded-lg border border-[#e2e8f0] p-3">
                  <div>
                    <p className="text-sm font-medium text-[#1a1a2e]">{w.title}</p>
                    <p className="text-xs text-gray-500">
                      {w.signedAt ? `Signed ${w.signedAt.toLocaleDateString()}` : "Not signed"}
                    </p>
                  </div>
                  {w.expiresAt && new Date(w.expiresAt) < new Date() && (
                    <span className="inline-flex rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                      Expired
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Instructor Notes */}
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <StickyNote className="h-5 w-5 text-[#c53030]" /> Instructor Notes
          </h2>
          {student.instructorNotes.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">No notes from instructors.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {student.instructorNotes.map((note) => (
                <div key={note.id} className="rounded-lg border border-[#e2e8f0] p-3">
                  <p className="text-sm text-gray-700">{note.content}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    {note.author.name} · {note.createdAt.toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Certificates */}
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1a1a2e]">
            <ScrollText className="h-5 w-5 text-[#c53030]" /> Belt Certificates
          </h2>
          <p className="mt-4 text-sm text-gray-400">Certificates are generated when a promotion is recorded. Use the Curriculum page to track progress and generate certificates.</p>
        </div>
      </div>
    </div>
  );
}
