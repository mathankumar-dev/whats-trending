import type { SpeedTag } from "./types";

const ULTRA_SLOWED_RE = /(?:ultra|mega|extreme)[\s\-_+]*slow(?:ed)?/i;
const SUPER_SLOWED_RE = /super[\s\-_+]*slow(?:ed)?/i;
const SLOWED_RE = /\bslow(?:ed)?(?:\s*(?:\+|&|and)\s*reverb)?\b/i;

export function normalizeTextForMatching(input: string): string {
  return input
    .normalize("NFKC")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildTrackDedupeKey(title: string): string {
  return normalizeTextForMatching(title)
    .toLowerCase()
    .replace(/#[\p{L}\p{N}_]+/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectSpeedTag(title: string): SpeedTag {
  const normalized = normalizeTextForMatching(title);
  if (ULTRA_SLOWED_RE.test(normalized)) {
    return "Ultra Slowed";
  }
  if (SUPER_SLOWED_RE.test(normalized)) {
    return "Super Slowed";
  }
  if (SLOWED_RE.test(normalized)) {
    return "Slowed";
  }
  return "Normal";
}

export function detectGenre(
  title: string,
): "Brazilian Funk" | "Montagem" | "Phonk" | "Edit Audio" {
  const lower = normalizeTextForMatching(title).toLowerCase();
  if (lower.includes("montagem")) return "Montagem";
  if (lower.includes("funk") || lower.includes("automotivo") || lower.includes("passo")) {
    return "Brazilian Funk";
  }
  if (lower.includes("phonk")) return "Phonk";
  return "Edit Audio";
}

export const SPEED_FILTER_OPTIONS: Array<"All" | SpeedTag> = [
  "All",
  "Normal",
  "Slowed",
  "Super Slowed",
  "Ultra Slowed",
];

export const SPEED_TAG_STYLES: Record<
  SpeedTag,
  { badge: string; dot: string; text: string }
> = {
  Normal: {
    badge: "bg-zinc-950/90 text-zinc-200 border-zinc-700/80",
    dot: "bg-emerald-400",
    text: "text-zinc-200",
  },
  Slowed: {
    badge: "bg-zinc-950/90 text-zinc-200 border-zinc-700/80",
    dot: "bg-sky-400",
    text: "text-zinc-200",
  },
  "Super Slowed": {
    badge: "bg-zinc-950/90 text-zinc-200 border-zinc-700/80",
    dot: "bg-amber-400",
    text: "text-zinc-200",
  },
  "Ultra Slowed": {
    badge: "bg-zinc-950/90 text-zinc-200 border-zinc-700/80",
    dot: "bg-rose-400",
    text: "text-zinc-200",
  },
};

export function decodeHtmlEntities(input: string): string {
  return input
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&#x27;", "'")
    .replaceAll("&apos;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(num);
}
