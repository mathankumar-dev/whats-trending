import { cacheLife, cacheTag } from "next/cache";
import {
  AUDIO_TYPE_PRESETS,
  isValidAudioTypePreset,
  isValidChartRegion,
} from "./audioOptions";
import {
  buildTrackDedupeKey,
  decodeHtmlEntities,
  detectGenre,
  detectSpeedTag,
  isLikelyCompilation,
} from "./speedTag";
import type {
  AudioMode,
  AudioResponse,
  AudioTrack,
  AudioTypePreset,
  ChartRegion,
  TrendingWindowDays,
} from "./types";

const YOUTUBE_SEARCH_ENDPOINT = "https://www.googleapis.com/youtube/v3/search";
const YOUTUBE_VIDEOS_ENDPOINT = "https://www.googleapis.com/youtube/v3/videos";
const MAX_EDIT_AUDIO_DURATION_SECONDS = 600;
const MAX_EDIT_AUDIO_RESULTS = 16;
const MAX_QUERY_LENGTH = 80;
const DEFAULT_REGION: ChartRegion = "US";
const DEFAULT_TYPE_PRESET: AudioTypePreset = "all";
const DEFAULT_WINDOW_DAYS: TrendingWindowDays = 7;

export interface GetTrendingAudiosOptions {
  mode?: AudioMode;
  region?: ChartRegion;
  typePreset?: AudioTypePreset;
  windowDays?: TrendingWindowDays;
  query?: string;
}

interface YouTubeThumbnails {
  maxres?: { url?: string };
  high?: { url?: string };
  medium?: { url?: string };
  default?: { url?: string };
}

interface YouTubeSnippet {
  title?: string;
  channelTitle?: string;
  publishedAt?: string;
  thumbnails?: YouTubeThumbnails;
}

interface YouTubeSearchItem {
  id?: {
    videoId?: string;
  };
  snippet?: YouTubeSnippet;
}

interface YouTubeVideoItem {
  id?: string;
  snippet?: YouTubeSnippet;
  contentDetails?: {
    duration?: string;
  };
  statistics?: {
    viewCount?: string;
  };
}

interface YouTubeApiError {
  error?: {
    message?: string;
  };
}

interface YouTubeSearchResponse extends YouTubeApiError {
  items?: YouTubeSearchItem[];
}

interface YouTubeVideosResponse extends YouTubeApiError {
  items?: YouTubeVideoItem[];
}

function normalizeQuery(raw?: string): string {
  if (!raw) return "";
  return raw.replace(/\s+/g, " ").trim().toLowerCase().slice(0, MAX_QUERY_LENGTH);
}

function normalizeWindowDays(raw?: number): TrendingWindowDays {
  if (raw === 14) return 14;
  if (raw === 30) return 30;
  return DEFAULT_WINDOW_DAYS;
}

function parseViewCount(raw?: string): number | undefined {
  if (!raw) return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function computeViewsPerDay(
  viewCount: number | undefined,
  publishedAt: string,
  nowMs: number,
): number | undefined {
  if (viewCount === undefined) return undefined;
  const publishedMs = Date.parse(publishedAt);
  if (!Number.isFinite(publishedMs)) return undefined;
  // Floor at 6 hours (0.25d) so brand-new uploads don't spike artificially.
  const ageDays = Math.max((nowMs - publishedMs) / 86_400_000, 0.25);
  return Math.round(viewCount / ageDays);
}

function parseIsoDuration(iso?: string): number | undefined {
  if (!iso) return undefined;
  const match = iso.match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/,
  );
  if (!match) return undefined;

  const days = match[1] ? Number.parseInt(match[1], 10) : 0;
  const hours = match[2] ? Number.parseInt(match[2], 10) : 0;
  const minutes = match[3] ? Number.parseInt(match[3], 10) : 0;
  const seconds = match[4] ? Number.parseInt(match[4], 10) : 0;
  const total = days * 86400 + hours * 3600 + minutes * 60 + seconds;

  return total > 0 ? total : undefined;
}

function pickThumbnail(
  thumbnails: YouTubeThumbnails | undefined,
  videoId: string,
): string {
  return (
    thumbnails?.high?.url ||
    thumbnails?.medium?.url ||
    thumbnails?.default?.url ||
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  );
}

async function fetchChartTracks(
  apiKey: string,
  region: ChartRegion,
  nowMs: number,
): Promise<AudioTrack[]> {
  const params = new URLSearchParams({
    part: "snippet,contentDetails,statistics",
    chart: "mostPopular",
    videoCategoryId: "10",
    regionCode: region,
    maxResults: "20",
    key: apiKey,
  });

  const res = await fetch(`${YOUTUBE_VIDEOS_ENDPOINT}?${params.toString()}`, {
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(6000),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as YouTubeVideosResponse | null;
    throw new Error(
      body?.error?.message || `YouTube API returned HTTP ${res.status}`,
    );
  }

  const data = (await res.json()) as YouTubeVideosResponse;
  const items = data.items ?? [];

  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const tracks: AudioTrack[] = [];

  for (const item of items) {
    const videoId = item.id;
    const rawTitle = item.snippet?.title;
    if (!videoId || !rawTitle || seenIds.has(videoId)) continue;

    const title = decodeHtmlEntities(rawTitle);
    const dedupeKey = buildTrackDedupeKey(title);
    if (dedupeKey && seenTitles.has(dedupeKey)) continue;

    seenIds.add(videoId);
    if (dedupeKey) seenTitles.add(dedupeKey);

    const publishedAt = item.snippet?.publishedAt || new Date(nowMs).toISOString();
    const viewCount = parseViewCount(item.statistics?.viewCount);

    tracks.push({
      id: `yt-${videoId}`,
      title,
      channel: decodeHtmlEntities(
        item.snippet?.channelTitle || "YouTube Creator",
      ),
      thumbnail: pickThumbnail(item.snippet?.thumbnails, videoId),
      url: `https://www.youtube.com/watch?v=${videoId}`,
      speedTag: detectSpeedTag(title),
      genre: detectGenre(title, "charts"),
      publishedAt,
      viewCount,
      viewsPerDay: computeViewsPerDay(viewCount, publishedAt, nowMs),
      durationSeconds: parseIsoDuration(item.contentDetails?.duration),
    });
  }

  if (tracks.length === 0) {
    throw new Error("YouTube Trending Music chart returned zero results.");
  }

  return tracks;
}

async function fetchEditAudioTracks(
  apiKey: string,
  typePreset: AudioTypePreset,
  windowDays: TrendingWindowDays,
  query: string,
  nowMs: number,
): Promise<AudioTrack[]> {
  const publishedAfter = new Date(
    nowMs - windowDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  const preset =
    AUDIO_TYPE_PRESETS.find((entry) => entry.id === typePreset) ??
    AUDIO_TYPE_PRESETS[0];

  const isCustomQuery = query.length > 0;
  const searchQueries = isCustomQuery ? [query] : preset.queries;
  const maxResults = searchQueries.length === 1 ? "20" : "10";

  const results = await Promise.all(
    searchQueries.map(async (term) => {
      const params = new URLSearchParams({
        part: "snippet",
        type: "video",
        order: "viewCount",
        maxResults,
        q: term,
        publishedAfter,
        videoCategoryId: "10",
        key: apiKey,
      });

      const res = await fetch(`${YOUTUBE_SEARCH_ENDPOINT}?${params.toString()}`, {
        next: { revalidate: 21600 },
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as YouTubeSearchResponse | null;
        throw new Error(
          body?.error?.message || `YouTube API returned HTTP ${res.status}`,
        );
      }

      const data = (await res.json()) as YouTubeSearchResponse;
      return data.items ?? [];
    }),
  );

  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const candidates: AudioTrack[] = [];

  for (const group of results) {
    for (const item of group) {
      const videoId = item.id?.videoId;
      const rawTitle = item.snippet?.title;
      if (!videoId || !rawTitle || seenIds.has(videoId)) continue;

      const title = decodeHtmlEntities(rawTitle);
      if (isLikelyCompilation(title)) continue;

      const dedupeKey = buildTrackDedupeKey(title);
      if (dedupeKey && seenTitles.has(dedupeKey)) continue;

      seenIds.add(videoId);
      if (dedupeKey) seenTitles.add(dedupeKey);

      candidates.push({
        id: `yt-${videoId}`,
        title,
        channel: decodeHtmlEntities(
          item.snippet?.channelTitle || "YouTube Creator",
        ),
        thumbnail: pickThumbnail(item.snippet?.thumbnails, videoId),
        url: `https://www.youtube.com/watch?v=${videoId}`,
        speedTag: detectSpeedTag(title),
        genre: detectGenre(title, "edit-audios"),
        publishedAt: item.snippet?.publishedAt || new Date(nowMs).toISOString(),
      });
    }
  }

  if (candidates.length === 0) {
    if (isCustomQuery) return [];
    throw new Error("YouTube search returned zero results.");
  }

  // Enrich all candidate IDs with viewCount + duration in a single 1-unit videos.list call.
  const ids = candidates.map((track) => track.id.replace(/^yt-/, ""));
  const enrichParams = new URLSearchParams({
    part: "contentDetails,statistics",
    id: ids.join(","),
    key: apiKey,
  });

  const enrichRes = await fetch(
    `${YOUTUBE_VIDEOS_ENDPOINT}?${enrichParams.toString()}`,
    {
      next: { revalidate: 21600 },
      signal: AbortSignal.timeout(6000),
    },
  );

  const statsById = new Map<
    string,
    { viewCount?: number; durationSeconds?: number }
  >();

  if (enrichRes.ok) {
    const enrichData = (await enrichRes.json()) as YouTubeVideosResponse;
    for (const item of enrichData.items ?? []) {
      if (!item.id) continue;
      statsById.set(item.id, {
        viewCount: parseViewCount(item.statistics?.viewCount),
        durationSeconds: parseIsoDuration(item.contentDetails?.duration),
      });
    }
  }

  const enriched: AudioTrack[] = [];

  for (const track of candidates) {
    const videoId = track.id.replace(/^yt-/, "");
    const meta = statsById.get(videoId);
    const durationSeconds = meta?.durationSeconds;

    if (
      durationSeconds !== undefined &&
      durationSeconds > MAX_EDIT_AUDIO_DURATION_SECONDS
    ) {
      continue;
    }

    const viewCount = meta?.viewCount;

    enriched.push({
      ...track,
      viewCount,
      viewsPerDay: computeViewsPerDay(viewCount, track.publishedAt, nowMs),
      durationSeconds,
    });
  }

  // Rank by views/day velocity so newly spiking tracks beat older coasting videos.
  enriched.sort(
    (a, b) =>
      (b.viewsPerDay ?? b.viewCount ?? 0) - (a.viewsPerDay ?? a.viewCount ?? 0),
  );

  return enriched.slice(0, MAX_EDIT_AUDIO_RESULTS);
}

async function getTrendingAudiosCached(
  mode: "edit-audios" | "charts",
  region: ChartRegion,
  typePreset: AudioTypePreset,
  windowDays: TrendingWindowDays,
  query: string,
): Promise<AudioResponse> {
  "use cache";
  cacheTag("youtube-audios");

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  const nowMs = Date.now();
  const meta =
    mode === "charts"
      ? { mode, region }
      : {
          mode,
          typePreset,
          windowDays,
          sort: "trending" as const,
          ...(query ? { query } : {}),
        };

  if (!apiKey) {
    cacheLife({
      stale: 30,
      revalidate: 60,
      expire: 360,
    });

    return {
      tracks: [],
      ...meta,
      updatedAt: new Date(nowMs).toISOString(),
      error: "YOUTUBE_API_KEY is not configured in .env.local.",
    };
  }

  try {
    const tracks =
      mode === "charts"
        ? await fetchChartTracks(apiKey, region, nowMs)
        : await fetchEditAudioTracks(apiKey, typePreset, windowDays, query, nowMs);

    cacheLife({
      stale: 600,
      revalidate: 21600,
      expire: 86400,
    });

    return {
      tracks,
      ...meta,
      updatedAt: new Date(nowMs).toISOString(),
    };
  } catch (err) {
    cacheLife({
      stale: 30,
      revalidate: 60,
      expire: 360,
    });

    return {
      tracks: [],
      ...meta,
      updatedAt: new Date(nowMs).toISOString(),
      error:
        err instanceof Error
          ? err.message
          : "Unable to reach YouTube Data API v3.",
    };
  }
}

export async function getTrendingAudios(
  options: GetTrendingAudiosOptions = {},
): Promise<AudioResponse> {
  const mode: "edit-audios" | "charts" =
    options.mode === "charts" ? "charts" : "edit-audios";
  const normalizedQuery =
    mode === "edit-audios" ? normalizeQuery(options.query) : "";
  const region: ChartRegion =
    mode === "charts" && isValidChartRegion(options.region ?? null)
      ? options.region!
      : DEFAULT_REGION;
  const typePreset: AudioTypePreset =
    mode === "edit-audios" &&
    !normalizedQuery &&
    isValidAudioTypePreset(options.typePreset ?? null)
      ? options.typePreset!
      : DEFAULT_TYPE_PRESET;
  const windowDays = normalizeWindowDays(options.windowDays);

  return getTrendingAudiosCached(
    mode,
    region,
    typePreset,
    windowDays,
    normalizedQuery,
  );
}
