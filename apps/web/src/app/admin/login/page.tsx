import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Gate } from "@/components/admin/gate";
import { PasswordForm } from "@/components/admin/password-form";
import { isAdmin } from "@/server/admin";
import { hasPassword } from "@/server/auth";
import { db, hasDb } from "@/server/db";
import { enter } from "../actions";

export const metadata: Metadata = { title: "Log in" };

export default async function Login() {
  await connection();
  if (await isAdmin()) redirect("/admin");
  if (!hasDb() || !(await hasPassword(await db()))) redirect("/admin/setup");
  return <Gate title="Admin login"><PasswordForm action={enter} button="Log in" fields={[{ name: "password", label: "Password", auto: "current-password" }]} /></Gate>;
}
