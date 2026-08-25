import { NextRequest } from "next/server";
import { db } from "@/db";
import { edits } from "@/db/schema";

export const runtime = "nodejs";

/**
 * Manually add a before/after pair to Kroma's gallery.
 * Perfect for showcasing edits made externally (e.g. Google AI Studio)
 * so your gallery looks full for demos and LinkedIn posts.
 */
export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const before = form.get("before");
    const after = form.get("after");
    const prompt = String(form.get("prompt") || "").trim();
    const preset = (form.get("preset") as string) || null;

    if (!(before instanceof File) || !(after instanceof File)) {
      return Response.json(
        { error: "Both 'before' and 'after' image files are required." },
        { status: 400 }
      );
    }
    if (!prompt) {
      return Response.json({ error: "'prompt' is required." }, { status: 400 });
    }

    const beforeBuf = Buffer.from(await before.arrayBuffer());
    const afterBuf = Buffer.from(await after.arrayBuffer());
    const beforeMime = before.type || "image/jpeg";
    const afterMime = after.type || "image/jpeg";

    const [row] = await db
      .insert(edits)
      .values({
        prompt,
        preset,
        originalImage: `data:${beforeMime};base64,${beforeBuf.toString("base64")}`,
        editedImage: `data:${afterMime};base64,${afterBuf.toString("base64")}`,
        modelNotes: "✨ Curated showcase edit",
        durationMs: 0,
      })
      .returning({ id: edits.id });

    return Response.json({ id: row?.id, ok: true });
  } catch (err) {
    console.error("[kroma] showcase upload failed:", err);
    const msg = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: msg }, { status: 500 });
  }
}
