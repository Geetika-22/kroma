export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  // Do not advertise server keys as "configured" — visitors use their own.
  const providers = [
    { id: "gemini", label: "Google Gemini 2.5", configured: false },
    { id: "openai", label: "OpenAI gpt-image-1", configured: false },
    { id: "openrouter", label: "OpenRouter", configured: false },
    { id: "grok", label: "Grok (xAI)", configured: false },
    { id: "huggingface", label: "HuggingFace", configured: false },
  ];
  const anyConfigured = providers.some((p) => p.configured);
  return Response.json({
    providers,
    anyConfigured,
    byok: true,
  });
}
