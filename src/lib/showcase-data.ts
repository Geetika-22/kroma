/**
 * Curated showcase edits shipped with Kroma.
 * These are always visible in the "Featured" section — no API required.
 * They demonstrate what Kroma can do with paid API keys enabled.
 */

export type ShowcaseItem = {
  id: string;
  before: string;
  after: string;
  prompt: string;
  preset: string;
  presetLabel: string;
  emoji: string;
  duration: string;
};

export const SHOWCASE_EDITS: ShowcaseItem[] = [
  {
    id: "beach",
    before: "/showcase/1-before.jpg",
    after: "/showcase/1-after.jpg",
    prompt: "Change the background to a golden hour beach with soft bokeh",
    preset: "background",
    presetLabel: "Change Background",
    emoji: "🌆",
    duration: "4.2s",
  },
  {
    id: "outfit",
    before: "/showcase/2-before.jpg",
    after: "/showcase/2-after.jpg",
    prompt: "Change the outfit to an elegant navy blue business blazer",
    preset: "outfit",
    presetLabel: "Change Outfit",
    emoji: "👗",
    duration: "5.1s",
  },
  {
    id: "cinematic",
    before: "/showcase/3-before.jpg",
    after: "/showcase/3-after.jpg",
    prompt: "Put me in a cozy Tokyo street at night with neon reflections",
    preset: "cinematic",
    presetLabel: "Cinematic Grade",
    emoji: "🎬",
    duration: "6.3s",
  },
  {
    id: "restore",
    before: "/showcase/4-before.jpg",
    after: "/showcase/4-after.jpg",
    prompt: "Restore this old family photo — remove noise, sharpen, natural colors",
    preset: "restore",
    presetLabel: "Restore Old Photo",
    emoji: "🖼️",
    duration: "3.8s",
  },
];
