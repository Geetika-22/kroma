import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kroma — The smartest way to edit, enhance, and reimagine your image",
  description:
    "Kroma is your personal AI photo studio right in your pocket. Edit, enhance and reimagine any image with Gemini 2.5 — without ever changing the true nature of a human or object.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-black text-white antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
