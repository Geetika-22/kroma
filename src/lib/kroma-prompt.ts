/**
 * Kroma Prompt Engineering
 * ------------------------
 * Nano Banana / Gemini 2.5 Flash Image works best with short, direct edit
 * instructions. Long "system prompts" cause it to reply with text instead
 * of returning an image. So we keep the wrapper minimal and imperative.
 */

const STYLE_HINTS: Record<string, string> = {
  enhance:
    "Enhance overall photo quality — sharpness, dynamic range, color, lighting. Keep it natural, no over-saturation or beauty filter.",
  background:
    "Replace only the background. Match new lighting onto the subject.",
  studio:
    "Convert into a professional studio portrait with soft key light, subtle rim light, clean neutral backdrop.",
  outfit:
    "Change only the clothing as described.",
  cinematic:
    "Apply cinematic color grading with filmic contrast.",
  bw: "Convert to a high-quality black and white photograph with rich tonal range.",
  restore:
    "Restore this photo — remove noise, scratches and blur, recover natural detail.",
  remove:
    "Cleanly remove the described object and reconstruct the background behind it.",
};

/**
 * Build a compact, image-first prompt. Order matters:
 *   1. The concrete edit instruction (what to change)
 *   2. The identity guardrails (what NOT to change)
 * No "you may refuse in text" clauses — those cause text-only responses.
 */
export function buildKromaPrompt(opts: {
  instruction: string;
  preset?: string | null;
  hasStyleRef?: boolean;
  hasOutfitRef?: boolean;
}): string {
  const preset = opts.preset?.toLowerCase();
  const styleHint = preset && STYLE_HINTS[preset] ? STYLE_HINTS[preset] : "";

  const editLine = opts.instruction.trim();
  const styleLine = styleHint ? ` ${styleHint}` : "";

  const extra: string[] = [];
  if (opts.hasOutfitRef) {
    extra.push(
      "An outfit reference image is attached. Recreate that garment (or a very close match in color, cut and fabric) on the person in the FIRST photo. Do not copy any other person's face from the reference."
    );
  }
  if (opts.hasStyleRef) {
    extra.push(
      "A style/inspiration image is attached. Match its mood, lighting, color grade, background vibe and overall theme. Do not copy any other person's identity from the reference — only the look."
    );
  }

  return [
    `Edit this photo: ${editLine}.${styleLine}`,
    extra.length ? extra.join(" ") : "",
    "",
    "Preserve everything else exactly as in the original — same face, same facial features, same skin tone, same age, same expression, same hair. Do not change identity. Keep the exact number of fingers, hands, arms and legs; do not add or remove any body parts. Keep body proportions, pose and gaze unchanged. Keep the true structure of every object in the scene. Only modify what the edit requests. Output must be photorealistic with no warping or artifacts.",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

export const KROMA_PRESETS = [
  { id: "enhance", label: "Auto Enhance", emoji: "✨" },
  { id: "background", label: "Change Background", emoji: "🌆" },
  { id: "studio", label: "Studio Portrait", emoji: "📸" },
  { id: "outfit", label: "Change Outfit", emoji: "👗" },
  { id: "cinematic", label: "Cinematic Grade", emoji: "🎬" },
  { id: "bw", label: "Black & White", emoji: "⚫" },
  { id: "restore", label: "Restore Old Photo", emoji: "🖼️" },
  { id: "remove", label: "Remove Object", emoji: "🧽" },
] as const;
