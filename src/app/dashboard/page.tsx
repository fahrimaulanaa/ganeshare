import { redirect } from "next/navigation";
import { activeStudent } from "@/lib/supabase/access";
import { createClient } from "@/lib/supabase/server";
import StudentHome from "./student-home";
import { logout } from "@/app/profile/actions";
import AdminDashboard from "./admin-dashboard";

export default async function Dashboard({ searchParams }: {
  searchParams: Promise<{ tab?: string; group?: string; status?: string; page?: string; refund?: string }>;
}) {
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  const student = !error && await activeStudent(client, user);
  if (!student) redirect("/login");
  if (student.isAdmin) {
    const { tab, group, status, page, refund } = await searchParams;
    return <AdminDashboard email={student.email} tab={tab} group={group} refunds={{status,page,refund}} logout={logout} />;
  }

  return <StudentHome />;
}
