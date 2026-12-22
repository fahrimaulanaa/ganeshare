import "server-only";
import { redirect } from "next/navigation";
import { activeStudent } from "./access";
import { createClient } from "./server";

export async function studentClient() {
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  const student = !error && await activeStudent(client, data.user);
  if (!student) redirect("/login");
  if (student.isAdmin) redirect("/dashboard");
  return client;
}
