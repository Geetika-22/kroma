<div align="center">

# 🎨 Kroma

### The smartest way to edit, enhance, and reimagine your image.

**Your personal AI photo studio right in your pocket — without ever changing the true nature of a human or object.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.1-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Gemini](https://img.shields.io/badge/Gemini-2.5%20Flash%20Image-8E75B2?logo=google&logoColor=white)](https://ai.google.dev/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

</div>

---

## ✨ The Problem

Every AI photo editor I tried had the same three flaws:

1. It **morphed the face** — I looked like a stranger.
2. It **added extra fingers** — a signature AI failure.
3. It **warped objects** — chairs bent, glasses melted, hands vanished.

The models were powerful, but the **prompt engineering was lazy**. So I built my own.

---

## 🧠 The Solution — Kroma

Kroma is a Next.js web app that wraps state-of-the-art image models (Google Gemini 2.5 Flash Image / "Nano Banana") with a custom **identity-preservation prompt engine** and a resilient **multi-provider fallback pipeline**.

The result: edits that change only what you asked for, and leave everything else pixel-faithful.

### 🎯 Core Features

| | |
|---|---|
| 🧬 **Identity Lock** | Every user prompt is wrapped with strict identity-preservation constraints before being sent to the model. |
| ✋ **Anatomy Guard** | Explicit rules prevent extra fingers, warped hands, and missing limbs. |
| 🎨 **8 Smart Presets** | Auto Enhance, Change Background, Studio Portrait, Change Outfit, Cinematic Grade, B&W, Restore Old Photo, Remove Object. |
| ⚡ **~5-second edits** | Powered by Gemini 2.5 Flash Image (Nano Banana), currently the world's best model for face/hand preservation. |
| 🔄 **Multi-provider fallback** | Automatic failover across Google Gemini, OpenAI `gpt-image-1`, and OpenRouter, with 3× retry and rate-limit backoff. |
| 🖼️ **Before/After slider** | Drag to compare original vs edited. |
| 💾 **Edit history** | Every edit is saved to PostgreSQL and displayed in a gallery. |
| 📱 **Beautiful dark UI** | Custom purple-cosmic design system with animated aurora, glassmorphism, and cinematic typography. |

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    Next.js 16 App Router                     │
│                                                              │
│  ┌────────────┐   ┌──────────────┐   ┌─────────────────┐   │
│  │  React UI  │──▶│  API Routes  │──▶│  Kroma Prompt   │   │
│  │  (Client)  │   │  (Edge/Node) │   │  Engineering    │   │
│  └────────────┘   └──────┬───────┘   └────────┬────────┘   │
│                          │                    │             │
│                          ▼                    ▼             │
│                   ┌──────────────┐   ┌────────────────┐    │
│                   │  Drizzle ORM │   │ Multi-Provider │    │
│                   │  → Postgres  │   │  Router (3×    │    │
│                   │  (history)   │   │  retry + fall  │    │
│                   └──────────────┘   │  back logic)   │    │
│                                      └───────┬────────┘    │
└──────────────────────────────────────────────┼──────────────┘
                                               │
                    ┌──────────────────────────┼──────────────┐
                    ▼                          ▼              ▼
             ┌─────────────┐         ┌───────────────┐  ┌──────────┐
             │   Google    │         │    OpenAI     │  │OpenRouter│
             │  Gemini 2.5 │         │ gpt-image-1   │  │ Gemini + │
             │Flash Image  │         │ (Images/Edit) │  │  FLUX    │
             └─────────────┘         └───────────────┘  └──────────┘
```

### Why this design?

- **Prompt engineering as a first-class layer** — the identity/anatomy rules live in `src/lib/kroma-prompt.ts`, so they can be tuned independently of the UI or the model.
- **Provider abstraction** — swapping models (Gemini → OpenAI → OpenRouter → future FLUX/SDXL) is a single-function change.
- **Client-side image compression** — phone photos are downscaled to 2048px before upload, avoiding request-size limits and speeding up round trips ~30×.
- **Graceful degradation** — if the primary provider fails (quota, rate-limit, safety refusal), the app automatically retries and falls back with backoff. Errors surface as actionable UI cards, not raw JSON.

---

## 🎨 The Kroma Prompt Engine

The magic isn't the model — it's the wrapper. Here's the actual prompt structure Kroma sends to every request:

```
Edit this photo: {user_instruction}. {preset_hint}

Preserve everything else exactly as in the original — same face, same
facial features, same skin tone, same age, same expression, same hair.
Do not change identity. Keep the exact number of fingers, hands, arms
and legs; do not add or remove any body parts. Keep body proportions,
pose and gaze unchanged. Keep the true structure of every object in
the scene. Only modify what the edit requests. Output must be
photorealistic with no warping or artifacts.
```

Three principles I learned the hard way:

1. **Edit instruction FIRST, then constraints.** Constraint-first prompts made Gemini return text instead of images.
2. **Never give the model an "escape hatch."** My first version ended with *"if this would violate the rules, refuse politely in text."* Gemini took that permission and returned zero images.
3. **Short, imperative, present-tense.** Nano Banana is not a chatbot; it's an image editor. Sentences it hasn't seen in image-editing training data confuse it.

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Framework | **Next.js 16** (App Router, Turbopack) | Server components + streaming + edge-ready APIs |
| Language | **TypeScript 5.9** | End-to-end type safety |
| Styling | **Tailwind CSS 4** + custom design tokens | Utility-first, no CSS-in-JS overhead |
| Database | **PostgreSQL + Drizzle ORM** | Type-safe SQL, migration-less schema push |
| AI Providers | Google Gemini 2.5 Flash Image, OpenAI `gpt-image-1`, OpenRouter | Multi-provider resilience |
| Image Ops | Client-side Canvas API (compression), `sharp`-free pipeline | Zero server-side image dependencies |
| Deployment | Vercel / Any Node host | Standard Next.js build |

---

## 🚀 Quick Start

### 1. Clone

```bash
git clone https://github.com/Geetika-22/kroma.git
cd kroma
npm install
```

### 2. Environment

Create a `.env` file:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/kroma

# Add at least ONE of these:
GEMINI_API_KEY=AIza...           # https://aistudio.google.com/apikey
OPENAI_API_KEY=sk-proj-...       # https://platform.openai.com/api-keys
OPENROUTER_API_KEY=sk-or-v1-...  # https://openrouter.ai/keys
```

### 3. Database

```bash
npx drizzle-kit push
```

### 4. Dev / Build

```bash
npm run dev            # local development
npm run build && npm start   # production
```

Open [http://localhost:3000](http://localhost:3000).

---

## 📸 Screenshots

_Add your own screenshots here after your first successful edits — they're the best part of your README._

| Landing | Editor | Before/After |
|---|---|---|
| _screenshot_ | _screenshot_ | _screenshot_ |

---

## 🧭 Roadmap

- [ ] Face-detection-driven mask inpainting for extra face safety
- [ ] Multi-image reference support (change outfit using a reference image)
- [ ] Batch mode (edit 20 photos with one prompt)
- [ ] Public share links with view counts
- [ ] Prompt history + one-click re-use
- [ ] Mobile PWA install
- [ ] FLUX.1 Kontext provider integration

---

## 💡 What I Learned

Building Kroma taught me things no textbook did:

- **Prompt engineering is real software engineering.** Small wording changes (word order, escape hatches, imperative vs descriptive) change model behavior more than parameter tuning.
- **Multimodal APIs are still messy.** The same "Gemini 2.5 Flash Image" model returns responses in 6+ different JSON shapes across providers — I wrote a shape-agnostic extractor.
- **Graceful degradation ≠ hiding errors.** Users want to know *why* something failed and *how* to fix it. Every error in Kroma renders as an actionable card with steps.
- **Free-tier boundaries are a UX problem.** I built a status endpoint + provider-configured indicator so users always know which AI is running.

---

## 👨‍💻 About Me

Hi, I'm **Geetika Pushparaj** — a **2nd-year CSBS (Computer Science & Business Systems) student** who was tired of AI editors ruining faces. So I built one that doesn't.

Open to internships and full-time offers in:
- Full-stack engineering (Next.js / TypeScript / Node)
- Applied AI / LLM product engineering
- Developer tooling & DX

📫 **Get in touch:** [geetikapushparaj@gmail.com](mailto:geetikapushparaj@gmail.com)
🔗 **LinkedIn:** [linkedin.com/in/geetika-pushparaj-351134391](https://www.linkedin.com/in/geetika-pushparaj-351134391)
🐙 **GitHub:** [github.com/Geetika-22](https://github.com/Geetika-22)

---

<div align="center">

**Made with 💜 and stubbornness.**

_If Kroma helped you or inspired you, please give this repo a ⭐ — it means a lot to a student building in public._

</div>
