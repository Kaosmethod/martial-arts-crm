import { getCurrentEmployee } from "@/lib/actions/employee";
import { redirect } from "next/navigation";
import AdminDashboard from "./admin-dashboard";

export default async function AdminPage() {
  const employee = await getCurrentEmployee();
  if (!employee) redirect("/employee/login");

  return <AdminDashboard employee={employee} />;
}
