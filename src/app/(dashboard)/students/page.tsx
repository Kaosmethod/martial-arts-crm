import { getStudents } from "@/lib/actions/students";
import StudentsTable from "./students-table";

export default async function StudentsPage() {
  const students = await getStudents();
  return <StudentsTable students={students} />;
}
