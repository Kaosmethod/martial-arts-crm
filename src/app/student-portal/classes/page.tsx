import { redirect } from "next/navigation";
import { getStudentSession } from "@/lib/student-auth";
import { getStudentClasses } from "@/lib/actions/class-signup";
import { Calendar, Clock, User, Users, Loader2 } from "lucide-react";
import { ClassCardClient } from "./class-card-client";

export const dynamic = "force-dynamic";

export default async function StudentClassesPage() {
  const session = await getStudentSession();
  if (!session) redirect("/student-portal/login");

  const classes = await getStudentClasses();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Class Sign-Up</h1>
        <p className="mt-1 text-sm text-gray-500">
          Register for upcoming classes or join waitlists when full.
        </p>
      </div>

      {classes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e2e8f0] py-32">
          <Calendar className="mb-3 h-12 w-12 text-gray-300" />
          <p className="text-sm font-medium text-gray-500">No upcoming classes</p>
          <p className="text-xs text-gray-400">
            No classes are scheduled for your programs yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {classes.map((cls) => (
            <ClassCardClient key={cls.id} cls={JSON.parse(JSON.stringify(cls))} />
          ))}
        </div>
      )}
    </div>
  );
}
