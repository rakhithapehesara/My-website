import type { Config, Context } from "@netlify/functions";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { projects } from "../../db/schema.js";
import { fail, isAdmin, unauthorized } from "../lib/auth.mjs";
import { CATEGORIES, parseProject } from "../lib/projects.mjs";

export default async (req: Request, context: Context) => {
  if (!isAdmin(context)) return unauthorized();

  const id = context.params.id;

  if (req.method === "GET" && !id) {
    const rows = await db.select().from(projects).orderBy(desc(projects.id));
    return Response.json(
      { categories: CATEGORIES, projects: rows },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const input = parseProject(await req.json().catch(() => null));
  if ("error" in input) return fail(400, input.error);

  if (req.method === "POST" && !id) {
    const [project] = await db.insert(projects).values(input).returning();
    return Response.json({ project }, { status: 201 });
  }

  if (req.method === "PUT" && /^\d{1,9}$/.test(id ?? "")) {
    const [project] = await db
      .update(projects)
      .set({ ...input, editedAt: new Date() })
      .where(eq(projects.id, Number(id)))
      .returning();
    return project ? Response.json({ project }) : fail(404, "That project no longer exists.");
  }

  return fail(404, "Not found.");
};

export const config: Config = {
  path: ["/api/admin/projects", "/api/admin/projects/:id"],
  method: ["GET", "POST", "PUT"],
};
