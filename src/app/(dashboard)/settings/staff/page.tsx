import { seedDefaultRoles, getStaffMembers, getStaffRoles } from "@/lib/actions/staff";
import StaffClient from "./staff-client";

export default async function StaffPage() {
  await seedDefaultRoles();
  const members = await getStaffMembers();
  const roles = await getStaffRoles();

  return <StaffClient members={members} roles={roles} />;
}
