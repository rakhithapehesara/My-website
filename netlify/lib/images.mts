import { getStore } from "@netlify/blobs";

// Previews use their own store so test uploads never mix with the live site's images.
export function imageStore() {
  const live = Netlify.context?.deploy?.context === "production";
  return getStore({
    name: live ? "project-images" : "project-images-preview",
    consistency: "strong",
  });
}

export const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

// Detects the type from the file's own bytes instead of trusting the browser.
export function detectImage(bytes: Buffer): string | undefined {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "png";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    return "webp";
  }
}
