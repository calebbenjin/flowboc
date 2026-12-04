import type { Metadata } from "next";
import { getAdminUsers } from "./queries";
import { AdminUsersClient } from "./admin-users-client";

export const metadata: Metadata = {
  title: "Users — Flowboc admin",
};

export default async function AdminUsersPage() {
  const users = await getAdminUsers();
  return <AdminUsersClient users={users} />;
}
