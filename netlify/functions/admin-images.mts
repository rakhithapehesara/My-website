import type { Config, Context } from "@netlify/functions";
import { randomUUID } from "node:crypto";
import { fail, isAdmin, unauthorized } from "../lib/auth.mjs";
import { detectImage, imageStore } from "../lib/images.mjs";

const MAX_BYTES = 4 * 1024 * 1024;

export default async (req: Request, context: Context) => {
  if (!isAdmin(context)) return unauthorized();

  const data = await req.arrayBuffer();
  if (data.byteLength > MAX_BYTES) return fail(413, "That image is too large.");
  const type = detectImage(Buffer.from(data));
  if (!type) return fail(415, "Use a JPG, PNG or WebP image.");

  const key = `${randomUUID()}.${type}`;
  await imageStore().set(key, data);
  return Response.json({ image: `/api/project-images/${key}` }, { status: 201 });
};

export const config: Config = { path: "/api/admin/images", method: "POST" };
