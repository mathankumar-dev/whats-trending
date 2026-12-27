import { NextRequest } from "next/server";
import { getTrendingAudios } from "@/lib/youtube";
import type { SpeedFilter } from "@/lib/types";

const VALID_SPEEDS = new Set<SpeedFilter>([
  "All",
  "Normal",
  "Slowed",
  "Super Slowed",
  "Ultra Slowed",
]);

export async function GET(request: NextRequest) {
  const data = await getTrendingAudios();
  const speedParam = request.nextUrl.searchParams.get("speed") as SpeedFilter | null;
  const query = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";

  let tracks = data.tracks;

  if (speedParam && VALID_SPEEDS.has(speedParam) && speedParam !== "All") {
    tracks = tracks.filter((track) => track.speedTag === speedParam);
  }

  if (query) {
    tracks = tracks.filter(
      (track) =>
        track.title.toLowerCase().includes(query) ||
        track.channel.toLowerCase().includes(query) ||
        track.genre.toLowerCase().includes(query) ||
        track.speedTag.toLowerCase().includes(query),
    );
  }

  return Response.json(
    {
      ...data,
      tracks,
      total: tracks.length,
    },
    {
      status: data.error ? 503 : 200,
      headers: {
        "Cache-Control": data.error
          ? "no-store"
          : "public, s-maxage=21600, stale-while-revalidate=3600",
      },
    },
  );
}
