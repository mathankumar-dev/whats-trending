"use client";

import { AlertCircle, Check, Heart, Plus, RotateCcw, X } from "lucide-react";
import { formatCompactNumber, normalizeTextForMatching } from "@/lib/speedTag";
import type { CharacterItem } from "@/lib/types";
import { MediaImage } from "./MediaImage";
import { CharacterCardSkeleton } from "./Skeletons";

interface CharacterSectionProps {
  characters: CharacterItem[];
  error?: string;
  isLoading: boolean;
  activeQuery: string;
  onClearQuery: () => void;
  searchQuery: string;
  selectedCharacterId: string | null;
  onSelectCharacter: (character: CharacterItem) => void;
  onResetSearch: () => void;
}

const SKELETON_COUNT = 10;

export function CharacterSection({
  characters,
  error,
  isLoading,
  activeQuery,
  onClearQuery,
  searchQuery,
  selectedCharacterId,
  onSelectCharacter,
  onResetSearch,
}: CharacterSectionProps) {
  const normalizedQuery = normalizeTextForMatching(searchQuery).toLowerCase();
  const isShowingLiveQuery =
    Boolean(activeQuery) &&
    normalizedQuery === normalizeTextForMatching(activeQuery).toLowerCase();

  const visibleCharacters =
    !normalizedQuery || isShowingLiveQuery
      ? characters
      : characters.filter(
          (item) =>
            normalizeTextForMatching(item.name)
              .toLowerCase()
              .includes(normalizedQuery) ||
            normalizeTextForMatching(item.franchise)
              .toLowerCase()
              .includes(normalizedQuery),
        );

  const statusDotClass = isLoading
    ? "bg-zinc-400"
    : error
      ? "bg-rose-400"
      : "bg-emerald-400";

  const statusText = isLoading
    ? "Searching..."
    : error
      ? "Unavailable"
      : activeQuery
        ? "AniList Search"
        : "AniList Live · 1h";

  return (
    <section
      aria-labelledby="trending-characters-heading"
      className="space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800/80 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="trending-characters-heading"
              className="text-lg font-semibold tracking-[-0.02em] text-zinc-100 sm:text-xl"
            >
              {activeQuery ? "Character Search Results" : "Trending Characters"}
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-400">
              <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass}`} />
              {statusText}
            </span>
          </div>
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-zinc-400">
            <span>
              {activeQuery
                ? "Live results from AniList GraphQL"
                : "Top 15 most-favourited on AniList"}
            </span>
            {activeQuery && (
              <span className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                <span>{activeQuery}</span>
                <button
                  type="button"
                  onClick={onClearQuery}
                  aria-label={`Clear character search ${activeQuery}`}
                  className="cursor-pointer text-zinc-500 transition-colors hover:text-zinc-100"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            )}
            <span className="text-zinc-700">/</span>
            {isLoading ? (
              <span className="font-mono text-zinc-500">Loading...</span>
            ) : (
              <span>
                <span className="font-mono tabular-nums text-zinc-300">
                  {visibleCharacters.length}
                </span>{" "}
                {visibleCharacters.length === 1 ? "character" : "characters"}
              </span>
            )}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Searching AniList characters"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 2xl:grid-cols-5"
        >
          {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
            <CharacterCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-[#111113] p-5 text-sm text-zinc-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="space-y-1">
            <p className="font-medium text-zinc-100">
              Could not load live AniList characters
            </p>
            <p className="text-xs text-zinc-400">{error}</p>
          </div>
        </div>
      ) : visibleCharacters.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-800 bg-[#111113] px-6 py-12 text-center">
          <div className="space-y-1">
            <p className="text-sm font-medium text-zinc-200">
              No characters found for &ldquo;{activeQuery || searchQuery}&rdquo;
            </p>
            <p className="text-xs text-zinc-500">
              {activeQuery
                ? "Try a different character name or return to top trending characters."
                : "Press Enter in the search bar to search all of AniList live."}
            </p>
          </div>
          <button
            type="button"
            onClick={activeQuery ? onClearQuery : onResetSearch}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {activeQuery ? "Back to Trending" : "Clear Search"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 2xl:grid-cols-5">
          {visibleCharacters.map((character, index) => {
            const isSelected = character.id === selectedCharacterId;

            return (
              <article
                key={character.id}
                className={`group flex flex-col overflow-hidden rounded-xl border bg-[#111113] transition-colors duration-150 ${
                  isSelected
                    ? "border-zinc-200 ring-1 ring-zinc-200/30"
                    : "border-zinc-800/90 hover:border-zinc-600"
                }`}
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden border-b border-zinc-800/80 bg-zinc-950">
                  <MediaImage
                    src={character.image}
                    alt={`${character.name} from ${character.franchise}`}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1536px) 22vw, 18vw"
                    fallbackLabel={character.name}
                    variant="character"
                    className="object-top transition-opacity duration-200 group-hover:opacity-90"
                  />

                  <span className="absolute left-2 top-2 rounded-md border border-zinc-700/80 bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-zinc-200">
                    #{index + 1}
                  </span>

                  <span
                    className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border border-zinc-700/80 bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-zinc-200"
                    title={`${character.favourites.toLocaleString()} favourites`}
                  >
                    <Heart className="h-2.5 w-2.5 text-zinc-400" />
                    {formatCompactNumber(character.favourites)}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2.5 p-3">
                  <div className="space-y-0.5">
                    <h3
                      className="truncate text-[13px] font-medium text-zinc-100"
                      title={character.name}
                    >
                      {character.name}
                    </h3>
                    <p
                      className="truncate text-[11px] text-zinc-500"
                      title={character.franchise}
                    >
                      {character.franchise}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectCharacter(character)}
                    className={`mt-auto inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors duration-150 ${
                      isSelected
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800 hover:text-zinc-50"
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        <span>Selected</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5 shrink-0" />
                        <span>Select for Edit</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
