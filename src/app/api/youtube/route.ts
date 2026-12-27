import { NextRequest } from "next/server";
import { getAppleTopSongs } from "@/lib/appleMusic";
import {
  isValidAudioTypePreset,
  isValidChartRegion,
  isValidSortMode,
  isValidWindowDays,
} from "@/lib/audioOptions";
import { isLikelyMemeOrEditVideo, normalizeTextForMatching } from "@/lib/speedTag";
import { getTrendingAudios } from "@/lib/youtube";
import type { AudioMode, SpeedFilter } from "@/lib/types";

const VALID_SPEEDS = new Set<SpeedFilter>([
  "All",
  "Normal",
  "Slowed",
  "Super Slowed",
  "Ultra Slowed",
]);

const MAX_QUERY_LENGTH = 80;

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const modeParam = searchParams.get("mode");
  const mode: AudioMode =
    modeParam === "charts"
      ? "charts"
      : modeParam === "top-songs"
        ? "top-songs"
        : "edit-audios";

  const regionParam = searchParams.get("region");
  const region = isValidChartRegion(regionParam) ? regionParam : "US";

  const typeParam = searchParams.get("type");
  const typePreset = isValidAudioTypePreset(typeParam) ? typeParam : "all";

  const windowDays = isValidWindowDays(searchParams.get("days"));
  const sort = isValidSortMode(searchParams.get("sort"));
  const minViewsRaw = Number.parseInt(searchParams.get("minViews") ?? "0", 10);
  const minViews = Number.isFinite(minViewsRaw) && minViewsRaw > 0 ? minViewsRaw : 0;
  const tracksOnly = searchParams.get("tracksOnly") === "true";

  const rawQuery = searchParams.get("q") ?? "";
  const cleanedQuery = rawQuery
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);

  const data =
    mode === "top-songs"
      ? await getAppleTopSongs(region)
      : await getTrendingAudios({
          mode,
          region,
          typePreset,
          windowDays,
          query: mode === "edit-audios" ? cleanedQuery : undefined,
        });

  let tracks = [...data.tracks];

  if (mode !== "edit-audios" && cleanedQuery) {
    const normalizedQuery = normalizeTextForMatching(cleanedQuery).toLowerCase();
    tracks = tracks.filter(
      (track) =>
        normalizeTextForMatching(track.title)
          .toLowerCase()
          .includes(normalizedQuery) ||
        normalizeTextForMatching(track.channel)
          .toLowerCase()
          .includes(normalizedQuery) ||
        track.genre.toLowerCase().includes(normalizedQuery) ||
        track.speedTag.toLowerCase().includes(normalizedQuery),
    );
  }

  const speedParam = searchParams.get("speed") as SpeedFilter | null;
  if (speedParam && VALID_SPEEDS.has(speedParam) && speedParam !== "All") {
    tracks = tracks.filter((track) => track.speedTag === speedParam);
  }

  if (minViews > 0) {
    tracks = tracks.filter((track) => (track.viewCount ?? 0) >= minViews);
  }

  if (tracksOnly) {
    tracks = tracks.filter((track) => !isLikelyMemeOrEditVideo(track.title));
  }

  if (mode === "edit-audios" && sort === "views") {
    tracks.sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0));
  }

  return Response.json(
    {
      ...data,
      sort: mode === "edit-audios" ? sort : undefined,
      tracks,
      total: tracks.length,
    },
    {
      status: data.error ? 503 : 200,
      headers: {
        "Cache-Control": data.error
          ? "no-store"
          : mode === "top-songs"
            ? "public, s-maxage=3600, stale-while-revalidate=600"
            : "public, s-maxage=21600, stale-while-revalidate=3600",
      },
    },
  );
}
