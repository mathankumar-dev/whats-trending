import { NextRequest } from "next/server";
import { getTrendingCharacters } from "@/lib/anilist";

export async function GET(request: NextRequest) {
  const data = await getTrendingCharacters();
  const query = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";

  const characters = query
    ? data.characters.filter(
        (char) =>
          char.name.toLowerCase().includes(query) ||
          char.franchise.toLowerCase().includes(query),
      )
    : data.characters;

  return Response.json(
    {
      ...data,
      characters,
      total: characters.length,
    },
    {
      status: data.error ? 503 : 200,
      headers: {
        "Cache-Control": data.error
          ? "no-store"
          : "public, s-maxage=3600, stale-while-revalidate=600",
      },
    },
  );
}
