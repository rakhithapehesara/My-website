import type { Config, Context } from "@netlify/functions";
import { endSession, fail, getAdminPassword, passwordMatches, startSession } from "../lib/auth.mjs";

export default async (req: Request, context: Context) => {
  if (req.method === "DELETE") {
    endSession(context);
    return Response.json({ ok: true });
  }

  const password = getAdminPassword();
  if (!password) return fail(503, "No admin password is set up for this site yet.");

  const body = await req.json().catch(() => null);
  if (typeof body?.password !== "string" || !passwordMatches(body.password, password)) {
    return fail(401, "That password is not correct.");
  }
  startSession(context, password);
  return Response.json({ ok: true });
};

export const config: Config = {
  path: "/api/admin/session",
  method: ["POST", "DELETE"],
  // Slows down password guessing.
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
