import type { Config } from "@netlify/functions";
import { desc, isNotNull, isNull, or } from "drizzle-orm";
import { db } from "../../db/index.js";
import { projects } from "../../db/schema.js";
import { CATEGORIES } from "../lib/projects.mjs";

// What the homepage needs on top of its own HTML: added projects and edited built-in cards.
export default async () => {
  const rows = await db
    .select()
    .from(projects)
    .where(or(isNull(projects.builtInCard), isNotNull(projects.editedAt)))
    .orderBy(desc(projects.id));

  const changes = rows
    .filter((row) => row.visible || row.builtInCard)
    .map(({ builtInCard, visible, title, category, image, notes }) =>
      visible
        ? { builtInCard, visible, title, category, categoryLabel: CATEGORIES[category], image, notes }
        : { builtInCard, visible },
    );

  return Response.json(
    { projects: changes },
    { headers: { "Cache-Control": "public, max-age=0, must-revalidate" } },
  );
};

export const config: Config = { path: "/api/projects", method: "GET" };
