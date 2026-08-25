# 🚀 Kroma Launch Kit

Everything you need to launch Kroma on LinkedIn, GitHub, and to reach out to recruiters.

---

## 📝 LinkedIn Post — Version 1 (The Story)

> **I got tired of AI photo editors ruining my face. So I built one that doesn't. 🎨**
>
> Meet **Kroma** — an AI photo studio that edits your images without changing the true nature of a human or object.
>
> As a 2nd-year CSBS student, I noticed every AI editor I tried had the same three failures:
>
> ❌ Faces morphed into strangers
> ❌ Extra fingers appeared out of nowhere
> ❌ Real-world objects (chairs, glasses, hands) got warped
>
> So I built Kroma — a Next.js web app powered by Google's Gemini 2.5 Flash Image, wrapped with a custom **identity-preservation prompt engine** and a resilient **multi-provider fallback pipeline**.
>
> ✨ What's inside:
> → 8 smart presets (Change Background, Studio Portrait, Cinematic Grade…)
> → ~5-second edits with pixel-perfect identity preservation
> → Automatic fallback between Gemini / OpenAI / OpenRouter
> → Before/After slider, edit history, beautiful dark UI
>
> 🛠 Stack: Next.js 16 · TypeScript · Tailwind CSS · PostgreSQL · Drizzle ORM · Gemini 2.5 · OpenAI · OpenRouter
>
> The tagline says it all: **"The smartest way to edit, enhance, and reimagine your image — your personal AI photo studio right in your pocket."**
>
> 🔗 Live demo: [YOUR-DEPLOYED-URL]
> 🐙 Source: [YOUR-GITHUB-URL]
> 📖 Full case study: [YOUR-DEPLOYED-URL]/about
>
> I'm open to **internships and full-time roles** in full-stack + applied AI. If Kroma resonates, I'd love to chat.
>
> \#buildinginpublic \#ai \#nextjs \#typescript \#studentprojects \#fullstack \#genai \#gemini

---

## 📝 LinkedIn Post — Version 2 (The Technical One)

> **Prompt engineering is real software engineering. Here's what I learned building Kroma. 🧠**
>
> Kroma is an AI photo editor I built as a 2nd-year CSBS student. It uses Google Gemini 2.5 Flash Image to edit photos without destroying faces or adding extra fingers.
>
> Three non-obvious lessons from shipping it:
>
> **1️⃣ Order matters more than words.**
> My first prompt put identity constraints first, then the edit instruction. Result: Gemini returned text instead of images. Flipping the order fixed it instantly.
>
> **2️⃣ Never give the model an escape hatch.**
> I originally ended my prompt with "if this would violate identity rules, refuse politely in text." Gemini took that permission and returned zero images. Removed the clause → images returned every time.
>
> **3️⃣ Multimodal APIs are still messy.**
> The same "Gemini 2.5 Flash Image" model returns responses in 6+ different JSON shapes across providers. I wrote a shape-agnostic extractor that walks every known layout.
>
> **Bonus lesson: errors are UX.**
> Every failure in Kroma renders as an actionable card — "Out of credits? Top up here." "Rate-limited? Wait 30s." "Auth error? Check your key." No stack traces, no cryptic JSON.
>
> 🛠 Stack: Next.js 16 · TypeScript · Tailwind · PostgreSQL · Drizzle ORM · Gemini 2.5 · OpenAI · OpenRouter
>
> 🔗 Try it: [YOUR-DEPLOYED-URL]
> 🐙 Code: [YOUR-GITHUB-URL]
>
> Open to internships + full-time roles in full-stack & applied AI. DMs open. 💬
>
> \#nextjs \#ai \#promptengineering \#buildinginpublic \#studentdev

---

## 📝 LinkedIn Post — Version 3 (Short & Sharp)

> Built an AI photo editor that doesn't ruin your face. 🎨
>
> **Kroma** — powered by Gemini 2.5, wrapped with a custom identity-preservation prompt engine, deployed on Next.js 16.
>
> Zero extra fingers. Zero warped objects. Just clean edits.
>
> Made this as a 2nd-year CSBS student because every existing tool disappointed me.
>
> 🔗 [YOUR-URL]
> 🐙 [YOUR-GITHUB]
>
> Open to internships. DMs open. 💜
>
> \#nextjs \#ai \#gemini \#buildinginpublic

---

## 🎬 What to include in your LinkedIn post

**Media (in this order of preference):**

1. **A short screen-recording** (15–30 seconds) showing:
   - Upload a photo of yourself
   - Type a prompt like "change background to a beach at sunset"
   - Click Generate
   - Drag the Before/After slider
   - **Tools to record:** Loom (free), OBS (free), or your phone screen recorder
2. **A carousel** of 4–6 images:
   - Slide 1: Hero screenshot with the tagline
   - Slide 2: Before/After split of one edit
   - Slide 3: The prompt engine diagram (screenshot from README)
   - Slide 4: The tech stack
   - Slide 5: "About me + hiring me" CTA
3. **A single hero screenshot** if you have nothing else

**Post at 9–10 AM IST on a Tuesday, Wednesday, or Thursday for best reach.**

---

## 🐙 GitHub Launch Checklist

### Before you push:

- [ ] Rename repo to `kroma` (lowercase)
- [ ] Set repo description to: **"The smartest way to edit, enhance, and reimagine your image. AI photo studio powered by Gemini 2.5 — without ever changing the true nature of a human or object."**
- [ ] Add topics: `nextjs`, `typescript`, `ai`, `gemini`, `openai`, `image-editing`, `tailwindcss`, `drizzle-orm`, `postgres`, `student-project`
- [ ] Add a `.gitignore` (Next.js template)
- [ ] Delete `.env` from history if pushed accidentally — use `.env.example` instead
- [ ] Add MIT `LICENSE` file
- [ ] Create `.env.example`:
  ```
  DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/kroma
  GEMINI_API_KEY=
  OPENAI_API_KEY=
  OPENROUTER_API_KEY=
  ```

### The README already has everything — but make sure to:

- [ ] Replace `YOUR_USERNAME`, `your@email.com`, `your-handle` with your real info
- [ ] Add 3 screenshots (Landing / Editor / Before-After) to the Screenshots section
- [ ] Pin the repo to your GitHub profile
- [ ] Add a website URL in the repo's "About" sidebar pointing to your deployed app

### Deploy in 5 minutes (Vercel):

1. Push repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) → import your repo
3. Add environment variables (`DATABASE_URL`, `OPENROUTER_API_KEY`, etc.)
4. For DB: use [Neon](https://neon.tech) (free) or [Supabase](https://supabase.com) (free) — get their connection string, paste into Vercel
5. Deploy → get a `kroma-yourname.vercel.app` URL
6. In Vercel Settings → Domains, you can add a custom domain later

---

## 📬 Recruiter Outreach — Cold Message Templates

### DM to a recruiter on LinkedIn (short version):

> Hi [Name], I'm [Your Name], a 2nd-year CSBS student. I just shipped **Kroma** — an AI photo editor built on Next.js 16 + Gemini 2.5 with a custom prompt-engineering pipeline for identity preservation. Live demo: [URL]. I'm actively looking for a 2026 internship in full-stack / applied AI. Would you be open to a short intro chat? Thanks either way — [Your Name]

### Email to an engineering manager (longer):

> Subject: 2nd-year CSBS student who ships — Kroma AI photo editor
>
> Hi [Name],
>
> I'm [Your Name], a 2nd-year CSBS student at [Your College]. I noticed [Company] is [doing X interesting thing / hiring for Y role], and I wanted to reach out.
>
> I recently shipped **Kroma** — an AI photo editor built on Next.js 16, TypeScript, and Google Gemini 2.5, with a custom identity-preservation prompt engine and a multi-provider fallback pipeline (Gemini → OpenAI → OpenRouter with retries, backoff, and shape-agnostic response parsing).
>
> Live demo → [URL]
> Case study → [URL]/about
> Source → [GitHub URL]
>
> I'd love to be considered for a 2026 summer internship at [Company]. Even 15 minutes on a call to chat about how you evaluate junior engineers would be hugely valuable.
>
> Thanks for your time.
>
> [Your Name]
> [Phone] · [LinkedIn]

---

## 🎯 Where to post Kroma (beyond LinkedIn)

1. **X (Twitter)** — tag `@openrouterai`, `@googledevs`, `@vercel`, `@drizzleorm`
2. **Reddit** — `r/SideProject`, `r/nextjs`, `r/webdev`, `r/learnprogramming` (with humility)
3. **Hacker News** — `Show HN: Kroma — AI photo editor that doesn't ruin faces`
4. **Peerlist / Product Hunt** — great for portfolios that recruiters actually browse
5. **Your college / GDG / CSI WhatsApp groups** — often forgotten but highest engagement
6. **DevPost** — enter it in any student hackathon retroactively if allowed

---

## 🔥 How to make Kroma even stronger for recruiters

### The 20% effort → 80% impact upgrades:

1. **Custom domain**: `kroma.app` costs ~₹800/year on Namecheap. Feels 10× more legit than `.vercel.app`.
2. **Analytics**: add [Plausible](https://plausible.io) or [Umami](https://umami.is) — free — so you can say "500 people used Kroma this week" in interviews.
3. **A demo video pinned to your GitHub README** using [asciinema](https://asciinema.org) for terminal or Loom for screen — dramatically increases repo stars.
4. **A blog post on Hashnode / Dev.to** — deep-dive on your prompt engineering. Recruiters read these more than READMEs.
5. **Contribute back**: after shipping, open a PR to the `@google/genai` docs fixing something you struggled with. Being cited on Google's own docs is a resume superpower.

### For every interview from this point on:

Bring Kroma up **within the first 3 minutes** using this line:
> "I built Kroma to learn what production AI engineering actually feels like. The hardest part wasn't the model — it was designing a prompt system, error surface, and fallback chain that gracefully handled every failure mode. Want me to walk through the architecture?"

Every interviewer will say yes. You now control the interview.

---

## 💰 Cost reality check (be honest in interviews)

Total spend to build Kroma:
- Development: **₹0** (Next.js + Postgres + free-tier APIs)
- Hosting: **₹0** (Vercel free tier)
- Domain (optional): **₹800/year**
- API costs during dev: **~₹200** (30-50 test edits on OpenRouter/Gemini)

**Total: under ₹1,000 for a portfolio piece that will get you your first job.**

That's a story recruiters *love*. Tell it.

---

Good luck. Now go post it. 🚀

_— Made for you. Ship it and DM me the link when it's live._
