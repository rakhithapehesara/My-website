// Keys match the category tabs in index.html; labels match the text on its cards.
export const CATEGORIES: Record<string, string> = {
  typesetting: "Typesetting",
  logos: "Logo Design",
  coverpages: "Cover Pages",
  cv: "CV Designs",
  cards: "Business Cards",
  socialmedia: "SM Posts",
  banners: "Banners",
  invitations: "Invitations",
  thumbnails: "YT Thumbnails",
  editing: "Photo Editing",
  reviews: "Reviews",
};

// Either an uploaded image or an image file in the website's root folder.
const IMAGE = /^(\/api\/project-images\/[a-z0-9-]+\.(jpg|png|webp)|[\w .()-]+\.(jpe?g|png|webp|gif|jfif))$/i;

export type ProjectInput = {
  title: string;
  category: string;
  image: string;
  notes: string;
  visible: boolean;
};

export function parseProject(body: any): ProjectInput | { error: string } {
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
  const { category, image, visible } = body ?? {};
  if (!title) return { error: "Enter a title." };
  if (title.length > 120) return { error: "Keep the title under 120 characters." };
  if (notes.length > 1000) return { error: "Keep the notes under 1000 characters." };
  if (typeof category !== "string" || !Object.hasOwn(CATEGORIES, category)) {
    return { error: "Choose a category." };
  }
  if (typeof image !== "string" || !IMAGE.test(image)) return { error: "Choose an image." };
  return { title, category, image, notes, visible: visible !== false };
}
