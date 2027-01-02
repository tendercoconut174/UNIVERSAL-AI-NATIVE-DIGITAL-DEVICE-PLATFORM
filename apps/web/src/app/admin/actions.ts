"use server";

import { redirect } from "next/navigation";
import { dropToken, keepToken, requireAdmin, tokenOf, visitorKey } from "@/server/admin";
import { changePassword, logIn, logOut, setUp, SHORTEST, type Outcome } from "@/server/auth";
import { db } from "@/server/db";

export type Answer = { error?: string; done?: string };
const WORDS = {
  wrong: "That is not right. Check it and try again.",
  wait: "Too many tries. Wait 15 minutes and try again.",
  short: `Choose a password with at least ${SHORTEST} characters.`,
  closed: "A password has already been set with this code.",
};
const text = (f: FormData, name: string) => { const x = f.get(name); return typeof x === "string" ? x : ""; };
const failed = (e: unknown): Outcome | null => { console.error("admin sign-in failed:", e instanceof Error ? e.message : e); return null; };
const DOWN = { error: "The database did not answer. Try again in a moment." };

export async function enter(_: Answer, form: FormData): Promise<Answer> {
  const r = await db().then(async (d) => logIn(d, text(form, "password"), await visitorKey())).catch(failed);
  if (!r) return DOWN;
  if ("error" in r) return { error: WORDS[r.error] };
  await keepToken(r.token);
  redirect("/admin");
}

export async function setFirst(_: Answer, form: FormData): Promise<Answer> {
  if (text(form, "password") !== text(form, "again")) return { error: "The two passwords are not the same." };
  const r = await db().then(async (d) => setUp(d, process.env.ADMIN_SETUP_CODE, text(form, "code"), text(form, "password"), await visitorKey())).catch(failed);
  if (!r) return DOWN;
  if ("error" in r) return { error: WORDS[r.error] };
  await keepToken(r.token);
  redirect("/admin");
}

export async function change(_: Answer, form: FormData): Promise<Answer> {
  await requireAdmin();
  if (text(form, "password") !== text(form, "again")) return { error: "The two new passwords are not the same." };
  const r = await db().then(async (d) => changePassword(d, text(form, "old"), text(form, "password"), await visitorKey())).catch(failed);
  if (!r) return DOWN;
  if ("error" in r) return { error: WORDS[r.error] };
  await keepToken(r.token);
  return { done: "The password is changed. All other devices are logged out." };
}

export async function leave() {
  const token = await tokenOf();
  if (token) await db().then((d) => logOut(d, token)).catch(failed);
  await dropToken();
  redirect("/admin/login");
}

export async function revoke(form: FormData) {
  await requireAdmin();
  const { revokeCredential } = await import("@/server/records");
  await revokeCredential(await db(), text(form, "id"), text(form, "reason")).catch(failed);
  redirect("/admin/credentials");
}
