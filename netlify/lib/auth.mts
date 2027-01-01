import type { Context } from "@netlify/functions";
import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const COOKIE = "roopa_admin";
const SESSION_SECONDS = 60 * 60 * 12;

const sha256 = (value: string) => createHash("sha256").update(value).digest();
const safeEqual = (a: string, b: string) => timingSafeEqual(sha256(a), sha256(b));

let cachedKey: { password: string; key: Buffer } | undefined;

// The signing key comes from the password, so changing the password signs everyone out.
function signingKey(password: string) {
  if (cachedKey?.password !== password) {
    cachedKey = { password, key: scryptSync(password, "roopa-admin-session", 32) };
  }
  return cachedKey.key;
}

const sign = (expires: string, password: string) =>
  createHmac("sha256", signingKey(password)).update(expires).digest("base64url");

export const getAdminPassword = () => Netlify.env.get("ADMIN_PASSWORD") || undefined;

export const passwordMatches = (given: string, password: string) => safeEqual(given, password);

export function startSession(context: Context, password: string) {
  const expires = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  context.cookies.set({
    name: COOKIE,
    value: `${expires}.${sign(expires, password)}`,
    path: "/api/admin",
    httpOnly: true,
    secure: true,
    sameSite: "Strict",
    maxAge: SESSION_SECONDS,
  });
}

export function endSession(context: Context) {
  context.cookies.delete({ name: COOKIE, path: "/api/admin" });
}

export function isAdmin(context: Context) {
  const password = getAdminPassword();
  const [expires, signature] = (context.cookies.get(COOKIE) ?? "").split(".");
  if (!password || !expires || !signature) return false;
  return Number(expires) > Date.now() / 1000 && safeEqual(signature, sign(expires, password));
}

export const fail = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export const unauthorized = () => fail(401, "Please sign in again.");
