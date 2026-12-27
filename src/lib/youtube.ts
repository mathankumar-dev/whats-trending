import { cacheLife, cacheTag } from "next/cache";
import {
  buildTrackDedupeKey,
  decodeHtmlEntities,
  detectGenre,
  detectSpeedTag,
} from "./speedTag";
import type { AudioResponse, AudioTrack } from "./types";

const YOUTUBE_SEARCH_ENDPOINT = "https://www.googleapis.com/youtube/v3/search";

const SEARCH_QUERIES = [
  "montagem slowed phonk",
  "brazilian funk edit audio",
  "ultra slowed phonk",
];

interface YouTubeSearchItem {
  id?: {
    videoId?: string;
  };
  snippet?: {
    title?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: {
      maxres?: { url?: string };
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
}

interface YouTubeSearchResponse {
  items?: YouTubeSearchItem[];
  error?: {
    message?: string;
  };
}

export async function getTrendingAudios(): Promise<AudioResponse> {
  "use cache";
  cacheTag("youtube-audios");

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();

  if (!apiKey) {
    cacheLife({
      stale: 30,
      revalidate: 60,
      expire: 360,
    });

    return {
      tracks: [],
      updatedAt: new Date().toISOString(),
      error: "YOUTUBE_API_KEY is not configured in .env.local.",
    };
  }

  try {
    const publishedAfter = new Date(
      Date.now() - 30 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const results = await Promise.all(
      SEARCH_QUERIES.map(async (query) => {
        const params = new URLSearchParams({
          part: "snippet",
          type: "video",
          order: "viewCount",
          maxResults: "8",
          q: query,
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
    const tracks: AudioTrack[] = [];

    for (const group of results) {
      for (const item of group) {
        const videoId = item.id?.videoId;
        const rawTitle = item.snippet?.title;
        if (!videoId || !rawTitle || seenIds.has(videoId)) continue;

        const title = decodeHtmlEntities(rawTitle);
        const dedupeKey = buildTrackDedupeKey(title);
        if (dedupeKey && seenTitles.has(dedupeKey)) continue;

        seenIds.add(videoId);
        if (dedupeKey) seenTitles.add(dedupeKey);
        const channel = decodeHtmlEntities(
          item.snippet?.channelTitle || "YouTube Creator",
        );
        const thumbnail =
          item.snippet?.thumbnails?.high?.url ||
          item.snippet?.thumbnails?.medium?.url ||
          item.snippet?.thumbnails?.default?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

        tracks.push({
          id: `yt-${videoId}`,
          title,
          channel,
          thumbnail,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          speedTag: detectSpeedTag(title),
          genre: detectGenre(title),
          publishedAt: item.snippet?.publishedAt || new Date().toISOString(),
        });
      }
    }

    if (tracks.length === 0) {
      throw new Error("YouTube search returned zero results.");
    }

    // Cache live YouTube results for 6 hours (21600s) to stay well within free quota.
    cacheLife({
      stale: 600,
      revalidate: 21600,
      expire: 86400,
    });

    return {
      tracks: tracks.slice(0, 16),
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    cacheLife({
      stale: 30,
      revalidate: 60,
      expire: 360,
    });

    return {
      tracks: [],
      updatedAt: new Date().toISOString(),
      error:
        err instanceof Error
          ? err.message
          : "Unable to reach YouTube Data API v3.",
    };
  }
}
