import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Gate } from "@/components/admin/gate";
import { PasswordForm } from "@/components/admin/password-form";
import { hasPassword, setupOpen, SHORTEST } from "@/server/auth";
import { db, hasDb } from "@/server/db";
import { setFirst } from "../actions";

export const metadata: Metadata = { title: "Set the password" };

/** Open until a password has been set, and again after ADMIN_SETUP_CODE was changed. */
export default async function Setup() {
  await connection();
  if (!hasDb()) return <Gate title="Not ready yet"><p className="text-lg text-soft">This site has no database yet. Connect one to the project, then deploy it again.</p></Gate>;
  const d = await db();
  if (!(await setupOpen(d, process.env.ADMIN_SETUP_CODE))) {
    if (await hasPassword(d)) redirect("/admin/login");
    return <Gate title="Not ready yet"><p className="text-lg text-soft">Add the setting ADMIN_SETUP_CODE with at least 16 characters to the project, then deploy it again.</p></Gate>;
  }
  return (
    <Gate title="Set the admin password">
      <PasswordForm action={setFirst} button="Set password and log in" fields={[
        { name: "code", label: "Setup code", hint: "The value of ADMIN_SETUP_CODE. It works once.", auto: "off" },
        { name: "password", label: "New password", hint: `At least ${SHORTEST} characters.`, auto: "new-password" },
        { name: "again", label: "New password again", auto: "new-password" },
      ]} />
    </Gate>
  );
}
