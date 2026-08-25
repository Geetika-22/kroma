import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

export const edits = pgTable("edits", {
  id: serial("id").primaryKey(),
  prompt: text("prompt").notNull(),
  preset: text("preset"),
  originalImage: text("original_image").notNull(), // data URL / base64
  editedImage: text("edited_image").notNull(),
  modelNotes: text("model_notes"), // Gemini text response
  durationMs: integer("duration_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Edit = typeof edits.$inferSelect;
export type NewEdit = typeof edits.$inferInsert;
