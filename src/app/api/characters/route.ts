import { NextRequest } from "next/server";
import { getTrendingCharacters } from "@/lib/anilist";

export async function GET(request: NextRequest) {
  const rawQuery = request.nextUrl.searchParams.get("q") ?? "";
  const query = rawQuery.replace(/\s+/g, " ").trim().slice(0, 80);
  const data = await getTrendingCharacters(query || undefined);

  return Response.json(
    {
      ...data,
      query: query || undefined,
      total: data.characters.length,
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
