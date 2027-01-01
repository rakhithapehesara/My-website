import type { Config, Context } from "@netlify/functions";
import { IMAGE_TYPES, imageStore } from "../lib/images.mjs";

export default async (_req: Request, context: Context) => {
  const { key } = context.params;
  const extension = key.match(/^[a-z0-9-]+\.(jpg|png|webp)$/)?.[1];
  const image = extension && (await imageStore().get(key, { type: "arrayBuffer" }));
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(image, {
    headers: {
      "Content-Type": IMAGE_TYPES[extension],
      "X-Content-Type-Options": "nosniff",
      // Every upload gets a new address, so an image never changes once cached.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};

export const config: Config = { path: "/api/project-images/:key", method: "GET" };
