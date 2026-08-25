import { NextRequest } from "next/server";
import { db } from "@/db";
import { edits } from "@/db/schema";
import { desc, eq, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const rows = await db
      .select({
        id: edits.id,
        prompt: edits.prompt,
        preset: edits.preset,
        editedImage: edits.editedImage,
        originalImage: edits.originalImage,
        durationMs: edits.durationMs,
        createdAt: edits.createdAt,
      })
      .from(edits)
      .orderBy(desc(edits.createdAt))
      .limit(24);

    return Response.json({ edits: rows });
  } catch (err) {
    console.error("[kroma] history error:", err);
    return Response.json({ edits: [] }, { status: 200 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const all = searchParams.get("all");

    if (all === "true") {
      await db.delete(edits);
      return Response.json({ ok: true, deleted: "all" });
    }
    if (id) {
      const idNum = Number(id);
      if (!Number.isFinite(idNum)) {
        return Response.json({ error: "invalid id" }, { status: 400 });
      }
      await db.delete(edits).where(eq(edits.id, idNum));
      return Response.json({ ok: true, deleted: idNum });
    }

    // Bulk delete: ?ids=1,2,3
    const idsParam = searchParams.get("ids");
    if (idsParam) {
      const ids = idsParam
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n));
      if (ids.length === 0) {
        return Response.json({ error: "no valid ids" }, { status: 400 });
      }
      await db.delete(edits).where(inArray(edits.id, ids));
      return Response.json({ ok: true, deleted: ids });
    }

    return Response.json(
      { error: "provide ?id=N, ?ids=1,2,3 or ?all=true" },
      { status: 400 }
    );
  } catch (err) {
    console.error("[kroma] delete error:", err);
    const msg = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: msg }, { status: 500 });
  }
}
