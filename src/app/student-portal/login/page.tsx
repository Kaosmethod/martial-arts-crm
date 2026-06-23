import { getStudentSession } from "@/lib/student-auth";
import { redirect } from "next/navigation";
import { StudentLoginForm } from "./login-form";

export default async function StudentLoginPage() {
  const session = await getStudentSession();
  if (session) redirect("/student-portal/dashboard");
  return <StudentLoginForm />;
}
