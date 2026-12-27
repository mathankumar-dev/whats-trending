import { cacheLife, cacheTag } from "next/cache";
import type { CharacterItem, CharacterResponse } from "./types";

const ANILIST_ENDPOINT = "https://graphql.anilist.co";
const MAX_QUERY_LENGTH = 80;

const TRENDING_CHARACTERS_QUERY = `
  query TrendingCharacters {
    Page(page: 1, perPage: 15) {
      characters(sort: [FAVOURITES_DESC]) {
        id
        name {
          full
        }
        image {
          large
        }
        favourites
        siteUrl
        media(sort: [POPULARITY_DESC], perPage: 1) {
          nodes {
            title {
              english
              romaji
            }
          }
        }
      }
    }
  }
`;

const SEARCH_CHARACTERS_QUERY = `
  query SearchCharacters($search: String!) {
    Page(page: 1, perPage: 15) {
      characters(search: $search, sort: [FAVOURITES_DESC]) {
        id
        name {
          full
        }
        image {
          large
        }
        favourites
        siteUrl
        media(sort: [POPULARITY_DESC], perPage: 1) {
          nodes {
            title {
              english
              romaji
            }
          }
        }
      }
    }
  }
`;

interface AniListCharacterNode {
  id: number;
  name?: { full?: string | null } | null;
  image?: { large?: string | null } | null;
  favourites?: number | null;
  siteUrl?: string | null;
  media?: {
    nodes?: Array<{
      title?: {
        english?: string | null;
        romaji?: string | null;
      } | null;
    } | null> | null;
  } | null;
}

interface AniListPayload {
  data?: {
    Page?: {
      characters?: AniListCharacterNode[] | null;
    } | null;
  } | null;
}

async function getCharactersCached(
  normalizedSearch: string,
): Promise<CharacterResponse> {
  "use cache";
  cacheTag("anilist-characters");

  const isSearch = normalizedSearch.length > 0;

  try {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(
        isSearch
          ? {
              query: SEARCH_CHARACTERS_QUERY,
              variables: { search: normalizedSearch },
            }
          : { query: TRENDING_CHARACTERS_QUERY },
      ),
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      throw new Error(`AniList returned HTTP ${res.status}`);
    }

    const payload = (await res.json()) as AniListPayload;
    const rawCharacters = payload.data?.Page?.characters ?? [];

    const characters: CharacterItem[] = rawCharacters
      .filter(
        (node): node is AniListCharacterNode =>
          Boolean(node?.id && node?.name?.full),
      )
      .map((node) => {
        const mediaNode = node.media?.nodes?.[0];
        const franchise =
          mediaNode?.title?.english?.trim() ||
          mediaNode?.title?.romaji?.trim() ||
          "Anime & Manga";

        return {
          id: `anilist-${node.id}`,
          name: node.name?.full?.trim() || "Unknown Character",
          franchise,
          image: node.image?.large?.trim() || "",
          favourites: node.favourites ?? 0,
          siteUrl: node.siteUrl ?? undefined,
        };
      });

    if (!isSearch && characters.length === 0) {
      throw new Error("AniList returned an empty character list.");
    }

    cacheLife({
      stale: 300,
      revalidate: 3600,
      expire: 86400,
    });

    return {
      characters,
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    cacheLife({
      stale: 30,
      revalidate: 60,
      expire: 360,
    });

    return {
      characters: [],
      updatedAt: new Date().toISOString(),
      error:
        err instanceof Error
          ? err.message
          : "Unable to reach AniList GraphQL API.",
    };
  }
}

export async function getTrendingCharacters(
  searchQuery?: string,
): Promise<CharacterResponse> {
  const normalizedSearch = (searchQuery ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);

  return getCharactersCached(normalizedSearch);
}
