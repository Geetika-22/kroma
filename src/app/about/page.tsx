import Link from "next/link";
import { KromaLogo } from "@/components/KromaLogo";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata = {
  title: "About Kroma — The Story Behind the AI Photo Studio",
  description:
    "How a 2nd-year CSBS student built an AI photo editor that keeps faces, hands and objects true to their real nature.",
};

export default function AboutPage() {
  return (
    <main className="kroma-bg min-h-screen relative overflow-hidden">
      <div className="kroma-aurora absolute inset-0 opacity-40 pointer-events-none" />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 lg:px-10 py-5 border-b border-white/5">
        <Link href="/"><KromaLogo /></Link>
        <div className="flex items-center gap-6 text-sm text-slate-300/80">
          <Link href="/" className="hover:text-white transition">← Back to editor</Link>
        </div>
      </nav>

      <article className="relative z-10 max-w-3xl mx-auto px-6 lg:px-10 py-16">
        {/* Hero */}
        <div className="mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-400/30 bg-violet-500/10 text-violet-200 text-xs font-semibold uppercase tracking-[0.2em] mb-6">
            Case Study · 2026
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-[1.05] mb-6">
            <span className="kroma-gradient-text">Kroma</span>
            <br />
            <span className="text-white">The story behind</span>
            <br />
            <span className="text-white">the AI photo studio.</span>
          </h1>
          <p className="text-lg text-slate-300/80 leading-relaxed">
            A honest write-up of how a 2nd-year CSBS student built an AI photo
            editor that finally doesn&apos;t destroy your face.
          </p>
        </div>

        {/* Sections */}
        <Section title="The problem" number="01">
          <p>
            I&apos;m a 2nd-year CSBS student. I love photography but I can&apos;t afford Photoshop or Lightroom. So I tried every AI photo editor I could find — Remini, Fotor, that new &quot;magic edit&quot; tool on my phone.
          </p>
          <p>
            Every single one had the same failures:
          </p>
          <ul>
            <li>My face turned into someone else&apos;s face.</li>
            <li>I got seven fingers.</li>
            <li>My glasses melted.</li>
            <li>The chair I was sitting on bent like a Dalí painting.</li>
          </ul>
          <p>
            The models were clearly powerful. The apps around them just weren&apos;t serious. I decided to see if I could do better.
          </p>
        </Section>

        <Section title="The first attempt (and why it failed)" number="02">
          <p>
            My first version was a Python + Gradio app running Stable Diffusion 1.5 inpainting on my laptop CPU. The pipeline was:
          </p>
          <ol>
            <li><b>YOLOv8</b> to detect the person and create a mask.</li>
            <li><b>MediaPipe</b> to extract 17 pose keypoints.</li>
            <li>A <b>rule-based planner</b> to convert user instructions into an inpainting prompt.</li>
            <li><b>Stable Diffusion 1.5 inpainting</b> to generate the result.</li>
          </ol>
          <p>
            It took 5–10 minutes per image on CPU. And the results were... okay. Better than nothing, but still artifact-heavy — because SD 1.5 was trained in 2022 and simply doesn&apos;t know how to draw hands well.
          </p>
          <p>
            More importantly: <b>the whole architecture was solving the wrong problem</b>. I was trying to reverse-engineer identity preservation from open-source models that weren&apos;t designed for it. Meanwhile, in 2025, Google shipped a model (Nano Banana) that did native identity-preserving edits out of the box.
          </p>
        </Section>

        <Section title="The pivot" number="03">
          <p>
            I threw the Python code away.
          </p>
          <p>
            I rebuilt Kroma as a <b>Next.js 16 web app</b>, wrapped <b>Google Gemini 2.5 Flash Image (Nano Banana)</b> as the primary editor, and added <b>OpenAI gpt-image-1</b> and <b>OpenRouter</b> as automatic fallbacks. The whole product went from 10-minute CPU renders to 5-second cloud edits.
          </p>
          <p>
            But raw API access wasn&apos;t enough. Nano Banana on its own still occasionally changed things it shouldn&apos;t. So I built the piece I&apos;m proudest of: <b>the Kroma Prompt Engine</b>.
          </p>
        </Section>

        <Section title="The Kroma Prompt Engine" number="04">
          <p>
            Every user instruction is wrapped by a strict identity-preservation prompt before it ever reaches the model:
          </p>
          <pre className="text-xs bg-black/60 border border-violet-400/20 rounded-2xl p-5 overflow-x-auto text-slate-300 leading-relaxed">
{`Edit this photo: {user_instruction}. {preset_hint}

Preserve everything else exactly as in the original — same face, 
same facial features, same skin tone, same age, same expression, 
same hair. Do not change identity. Keep the exact number of fingers, 
hands, arms and legs; do not add or remove any body parts. Keep 
body proportions, pose and gaze unchanged. Keep the true structure 
of every object in the scene. Only modify what the edit requests. 
Output must be photorealistic with no warping or artifacts.`}
          </pre>
          <p>Three things I learned tuning this prompt:</p>
          <ol>
            <li><b>Order matters.</b> Instruction first, constraints after. When I put constraints first, Gemini started returning text instead of images.</li>
            <li><b>Never give an escape hatch.</b> My first version ended with &quot;if this would violate the rules, refuse politely in text.&quot; Gemini took that permission and returned zero images. Removed the clause → images returned every time.</li>
            <li><b>Short, imperative, present-tense.</b> Nano Banana is an image editor, not a chatbot. Every extra word of chit-chat degrades reliability.</li>
          </ol>
        </Section>

        <Section title="The engineering underneath" number="05">
          <p>Building a production-grade multimodal app taught me things I couldn&apos;t have learned in any lecture:</p>
          <ul>
            <li>
              <b>Client-side image compression.</b> Phone photos are 10–20 MB. I downscale to 2048px + JPEG-0.9 in the browser using Canvas API before upload — payload drops to ~500 KB with zero visible quality loss.
            </li>
            <li>
              <b>Multipart uploads instead of base64-in-JSON.</b> Saved 33% on payload size and eliminated body-size errors on serverless.
            </li>
            <li>
              <b>Multi-provider resilience.</b> On any failure (quota, safety refusal, empty response, network) Kroma retries up to 3× with exponential backoff, then falls over to the next provider automatically.
            </li>
            <li>
              <b>Shape-agnostic response parser.</b> OpenRouter returns image data in 6+ different JSON layouts depending on the model. I wrote a defensive extractor that walks every known shape.
            </li>
            <li>
              <b>Errors as UX.</b> Every failure surfaces as an actionable card with next-step links — not a stack trace. &quot;Out of credits&quot; shows the top-up URL. &quot;Rate-limited&quot; shows the wait time. &quot;Auth error&quot; shows the settings page.
            </li>
          </ul>
        </Section>

        <Section title="What I&apos;d do next" number="06">
          <p>Kroma is v1. On the roadmap:</p>
          <ul>
            <li>Face-detection-driven mask inpainting for double-layer safety.</li>
            <li>Multi-image reference support (edit outfit using a reference photo).</li>
            <li>Batch mode: edit 20 photos with one prompt.</li>
            <li>FLUX.1 Kontext as a fourth provider.</li>
            <li>Mobile PWA install + share links.</li>
          </ul>
        </Section>

        <Section title="Why I built it" number="07">
          <p>
            Honestly? To learn, and to prove I could. I&apos;m in my second year and I want to work on real AI products — not just do tutorials. Kroma is my public argument that I can ship one.
          </p>
          <p>
            If you&apos;re a recruiter, founder, or engineer reading this: I&apos;m <b>open to internships and full-time offers</b> in full-stack engineering, applied AI, and developer tooling. My email is in the footer.
          </p>
          <p>
            If you&apos;re another student: I promise it looks harder than it is. The full source is on GitHub. Fork it, ship your version, tag me on LinkedIn. I&apos;ll boost you.
          </p>
        </Section>

        <Section title="The honest constraint" number="08">
          <p>
            One thing I want to be transparent about: <b>Kroma&apos;s live AI edits are currently locked behind a paid API key.</b>
          </p>
          <p>
            Every serious image-editing model in 2026 (Gemini 2.5 Flash Image, OpenAI gpt-image-1, FLUX.1 Kontext) costs money — around $0.005 to $0.04 per edit. I&apos;m 18, I just started my second year, and I don&apos;t have a credit card yet. My initial OpenRouter free credits ran out after my first few test edits.
          </p>
          <p>
            I could have shipped Kroma with fake AI-generated demo images that <i>look</i> like real edits but morph the person&apos;s face. I refused — because the entire point of Kroma is <b>identity preservation</b>. Faking it would betray the promise.
          </p>
          <p>
            So Kroma is honest: the full engineering pipeline is production-ready and open-source, and it will do real, beautiful edits the moment a paid API key is added. It costs $5 to unlock. I&apos;m saving up.
          </p>
          <p>
            That&apos;s the story. If you&apos;re a recruiter reading this and it made you smile — I&apos;d love to hear from you.
          </p>
        </Section>

        {/* CTA */}
        <div className="mt-16 rounded-3xl border border-violet-400/30 bg-gradient-to-br from-violet-500/10 via-fuchsia-500/5 to-pink-500/10 p-8 text-center">
          <div className="text-3xl mb-2">👋</div>
          <h3 className="text-2xl font-black text-white mb-2">Let&apos;s build something.</h3>
          <p className="text-slate-300 mb-6 max-w-md mx-auto">
            I&apos;m looking for internships and my first full-time role. If Kroma made you think, let&apos;s talk.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a
              href={`mailto:${SITE_CONFIG.email}`}
              className="kroma-btn-primary px-5 py-3 rounded-xl font-black uppercase tracking-widest text-xs text-white"
            >
              📧 Email me
            </a>
            <a
              href={SITE_CONFIG.linkedin}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-widest border border-white/20 bg-white/5 hover:bg-white/10 text-white"
            >
              🔗 LinkedIn
            </a>
            <a
              href={SITE_CONFIG.githubRepo}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-widest border border-white/20 bg-white/5 hover:bg-white/10 text-white"
            >
              🐙 GitHub
            </a>
          </div>
        </div>
      </article>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 px-6 py-10 text-center">
        <p className="text-xs text-slate-500">
          Built with 💜 by a CSBS student · <Link href="/" className="text-violet-300 hover:text-white">Try the editor →</Link>
        </p>
      </footer>
    </main>
  );
}

function Section({
  title,
  number,
  children,
}: {
  title: string;
  number: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-14">
      <div className="flex items-baseline gap-4 mb-4">
        <span className="text-sm font-mono font-black kroma-gradient-text">{number}</span>
        <h2 className="text-2xl md:text-3xl font-black text-white">{title}</h2>
      </div>
      <div className="prose prose-invert prose-lg max-w-none text-slate-300/90 leading-relaxed [&>p]:mb-4 [&>ul]:mb-4 [&>ol]:mb-4 [&>ul>li]:mb-1.5 [&>ol>li]:mb-1.5 [&>ul]:list-disc [&>ol]:list-decimal [&>ul]:pl-6 [&>ol]:pl-6 [&_b]:text-white [&_pre]:my-4">
        {children}
      </div>
    </section>
  );
}
