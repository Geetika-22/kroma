import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Outfit, Sora } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kroma — The smartest way to edit, enhance, and reimagine your image",
  description:
    "Kroma is your personal AI photo studio right in your pocket. Edit, enhance and reimagine any image — without ever changing the true nature of a human or object.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${sora.variable}`}>
      <body className="bg-black text-white antialiased min-h-screen font-sans">
        {children}
      </body>
    </html>
  );
}
