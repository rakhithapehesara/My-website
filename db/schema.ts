import { boolean, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const projects = pgTable("projects", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  // Set only for the cards written directly in index.html; matches the card's CSS class there.
  builtInCard: text("built_in_card").unique(),
  title: text().notNull(),
  category: text().notNull(),
  image: text().notNull(),
  notes: text().notNull().default(""),
  visible: boolean().notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // Null until edited, so untouched built-in cards keep using index.html as is.
  editedAt: timestamp("edited_at", { withTimezone: true }),
});
