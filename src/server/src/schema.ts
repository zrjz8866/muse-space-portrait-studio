import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const works = sqliteTable("works", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  blobKey: text("blob_key").notNull(),
  imageUrl: text("image_url").notNull(),
  prompt: text("prompt").notNull(),
  settingsJson: text("settings_json").notNull(),
  favorite: integer("favorite").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
