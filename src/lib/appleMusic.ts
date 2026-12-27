import { cacheLife, cacheTag } from "next/cache";
import { buildTrackDedupeKey, detectGenre, detectSpeedTag } from "./speedTag";
import type { AudioResponse, AudioTrack, ChartRegion } from "./types";

interface AppleRssSong {
  id?: string;
  name?: string;
  artistName?: string;
  releaseDate?: string;
  artworkUrl100?: string;
  url?: string;
}

interface AppleRssResponse {
  feed?: {
    results?: AppleRssSong[];
  };
}

export async function getAppleTopSongs(
  region: ChartRegion = "US",
): Promise<AudioResponse> {
  "use cache";
  cacheTag("apple-top-songs");

  const storefront = region.toLowerCase();
  const endpoint = `https://rss.applemarketingtools.com/api/v2/${storefront}/music/most-played/20/songs.json`;

  try {
    const res = await fetch(endpoint, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      throw new Error(`Apple Music chart returned HTTP ${res.status}`);
    }

    const payload = (await res.json()) as AppleRssResponse;
    const items = payload.feed?.results ?? [];

    const seen = new Set<string>();
    const tracks: AudioTrack[] = [];

    for (const song of items) {
      const id = song.id?.trim();
      const rawTitle = song.name?.trim();
      if (!id || !rawTitle) continue;

      const dedupeKey = buildTrackDedupeKey(rawTitle);
      if (dedupeKey && seen.has(dedupeKey)) continue;
      if (dedupeKey) seen.add(dedupeKey);

      const artwork = song.artworkUrl100
        ? song.artworkUrl100.replace(/\/\d+x\d+bb\./, "/600x600bb.")
        : "";

      tracks.push({
        id: `apple-${region}-${id}`,
        title: rawTitle,
        channel: song.artistName?.trim() || "Artist",
        thumbnail: artwork,
        url:
          song.url?.trim() ||
          `https://www.youtube.com/results?search_query=${encodeURIComponent(
            `${rawTitle} ${song.artistName ?? ""}`.trim(),
          )}`,
        speedTag: detectSpeedTag(rawTitle),
        genre: detectGenre(rawTitle, "charts"),
        publishedAt: song.releaseDate
          ? new Date(song.releaseDate).toISOString()
          : new Date().toISOString(),
      });
    }

    if (tracks.length === 0) {
      throw new Error("Apple Music chart returned zero songs.");
    }

    cacheLife({
      stale: 300,
      revalidate: 3600,
      expire: 86400,
    });

    return {
      tracks,
      mode: "top-songs",
      region,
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
      mode: "top-songs",
      region,
      updatedAt: new Date().toISOString(),
      error:
        err instanceof Error
          ? err.message
          : "Unable to reach Apple Music Top Songs chart.",
    };
  }
}
