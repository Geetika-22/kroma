export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const providers = [
    { id: "gemini", label: "Google Gemini 2.5", configured: !!process.env.GEMINI_API_KEY },
    { id: "openai", label: "OpenAI gpt-image-1", configured: !!process.env.OPENAI_API_KEY },
    { id: "openrouter", label: "OpenRouter", configured: !!process.env.OPENROUTER_API_KEY },
    { id: "grok", label: "Grok (xAI)", configured: !!process.env.XAI_API_KEY },
    { id: "huggingface", label: "HuggingFace", configured: !!process.env.HUGGINGFACE_API_KEY },
  ];
  const anyConfigured = providers.some((p) => p.configured);
  return Response.json({
    providers,
    anyConfigured,
    byok: true,
  });
}
