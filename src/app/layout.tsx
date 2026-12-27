import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "whats-trending — Trending Phonk, Funk & Character Hype for Editors",
  description:
    "Discover trending fictional characters and viral Phonk, Brazilian Funk, and Montagem edit audios to build high-view short-form video edit ideas.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#0a0a0b] text-zinc-100 selection:bg-zinc-700 selection:text-zinc-50">
        {children}
      </body>
    </html>
  );
}
