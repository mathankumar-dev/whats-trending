import type {
  AudioSortMode,
  AudioTypePreset,
  ChartRegion,
  TrendingWindowDays,
} from "./types";

export const AUDIO_TYPE_PRESETS: Array<{
  id: AudioTypePreset;
  label: string;
  queries: string[];
}> = [
  {
    id: "all",
    label: "All Types",
    queries: ["montagem", "brazilian funk", "phonk"],
  },
  {
    id: "phonk",
    label: "Phonk",
    queries: ["phonk"],
  },
  {
    id: "brazilian-funk",
    label: "Brazilian Funk",
    queries: ["brazilian funk"],
  },
  {
    id: "montagem",
    label: "Montagem",
    queries: ["montagem"],
  },
  {
    id: "edit-audio",
    label: "Edit Audio",
    queries: ["edit audio"],
  },
  {
    id: "hardtekk",
    label: "Hardtekk / Jumpstyle",
    queries: ["hardtekk jumpstyle"],
  },
];

export const CHART_REGIONS: Array<{
  code: ChartRegion;
  label: string;
}> = [
  { code: "US", label: "US" },
  { code: "BR", label: "Brazil" },
  { code: "IN", label: "India" },
  { code: "GB", label: "UK" },
  { code: "JP", label: "Japan" },
];

export const TRENDING_WINDOWS: Array<{
  days: TrendingWindowDays;
  label: string;
}> = [
  { days: 7, label: "7d" },
  { days: 14, label: "14d" },
  { days: 30, label: "30d" },
];

export const MIN_VIEW_OPTIONS: Array<{
  value: number;
  label: string;
}> = [
  { value: 0, label: "Any views" },
  { value: 100_000, label: "100K+" },
  { value: 500_000, label: "500K+" },
  { value: 1_000_000, label: "1M+" },
];

export function isValidAudioTypePreset(
  value: string | null,
): value is AudioTypePreset {
  return AUDIO_TYPE_PRESETS.some((preset) => preset.id === value);
}

export function isValidChartRegion(value: string | null): value is ChartRegion {
  return CHART_REGIONS.some((region) => region.code === value);
}

export function isValidWindowDays(value: string | null): TrendingWindowDays {
  if (value === "14") return 14;
  if (value === "30") return 30;
  return 7;
}

export function isValidSortMode(value: string | null): AudioSortMode {
  return value === "views" ? "views" : "trending";
}

export function formatDuration(seconds: number | undefined): string | null {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return null;
  }
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatAgeShort(publishedAt: string, nowMs: number): string | null {
  const ts = Date.parse(publishedAt);
  if (!Number.isFinite(ts)) return null;
  const diffHours = Math.max(0, (nowMs - ts) / 3_600_000);
  if (diffHours < 1) return "just now";
  if (diffHours < 24) return `${Math.floor(diffHours)}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return `${Math.floor(diffDays / 30)}mo ago`;
}
