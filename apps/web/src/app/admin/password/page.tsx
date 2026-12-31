import type { Metadata } from "next";
import { PasswordForm } from "@/components/admin/password-form";
import { Shell } from "@/components/admin/shell";
import { requireAdmin } from "@/server/admin";
import { SHORTEST } from "@/server/auth";
import { change } from "../actions";

export const metadata: Metadata = { title: "Change password" };

export default async function Password() {
  await requireAdmin();
  return (
    <Shell>
      <div className="max-w-sm">
        <h1 className="mb-6 text-3xl font-bold tracking-tight">Change password</h1>
        <PasswordForm action={change} button="Change password" fields={[
          { name: "old", label: "Current password", auto: "current-password" },
          { name: "password", label: "New password", hint: `At least ${SHORTEST} characters.`, auto: "new-password" },
          { name: "again", label: "New password again", auto: "new-password" },
        ]} />
      </div>
    </Shell>
  );
}
