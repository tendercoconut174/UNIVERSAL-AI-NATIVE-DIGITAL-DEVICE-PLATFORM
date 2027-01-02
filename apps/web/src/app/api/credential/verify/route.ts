import type { NextRequest } from "next/server";
import { hasDb, db } from "@/server/db";
import { verifyCredential } from "@/server/records";

/** Public verification: issued here, signature sound, not revoked. No account needed. */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!hasDb())
    return Response.json({ found: false, valid: false, revoked: false }, { headers: { "cache-control": "no-store" } });
  try {
    const out = await verifyCredential(await db(), id);
    return Response.json(out, { status: out.found ? 200 : 404, headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "Verification is unavailable just now." }, { status: 503 });
  }
}
