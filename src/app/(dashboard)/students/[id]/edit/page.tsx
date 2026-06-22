import { getStudent } from "@/lib/actions/students";
import { notFound } from "next/navigation";
import { EditStudentForm } from "./form";

export default async function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await getStudent(id);
  if (!student) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Edit Student</h1>
        <p className="mt-1 text-sm text-gray-500">{student.firstName} {student.lastName}</p>
      </div>

      <EditStudentForm student={student} />
    </div>
  );
}
