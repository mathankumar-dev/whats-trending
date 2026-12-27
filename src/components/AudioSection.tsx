"use client";

import {
  AlertCircle,
  Check,
  ExternalLink,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  normalizeTextForMatching,
  SPEED_FILTER_OPTIONS,
  SPEED_TAG_STYLES,
} from "@/lib/speedTag";
import type { AudioTrack, SpeedFilter } from "@/lib/types";
import { MediaImage } from "./MediaImage";

interface AudioSectionProps {
  tracks: AudioTrack[];
  error?: string;
  searchQuery: string;
  speedFilter: SpeedFilter;
  onSpeedFilterChange: (filter: SpeedFilter) => void;
  selectedAudioId: string | null;
  onSelectAudio: (track: AudioTrack) => void;
  onResetFilters: () => void;
}

export function AudioSection({
  tracks,
  error,
  searchQuery,
  speedFilter,
  onSpeedFilterChange,
  selectedAudioId,
  onSelectAudio,
  onResetFilters,
}: AudioSectionProps) {
  const normalizedQuery = normalizeTextForMatching(searchQuery).toLowerCase();

  const searchMatchedTracks = tracks.filter((track) => {
    if (!normalizedQuery) return true;
    return (
      normalizeTextForMatching(track.title)
        .toLowerCase()
        .includes(normalizedQuery) ||
      normalizeTextForMatching(track.channel)
        .toLowerCase()
        .includes(normalizedQuery) ||
      track.genre.toLowerCase().includes(normalizedQuery) ||
      track.speedTag.toLowerCase().includes(normalizedQuery)
    );
  });

  const countForFilter = (filter: SpeedFilter) => {
    if (filter === "All") return searchMatchedTracks.length;
    return searchMatchedTracks.filter((track) => track.speedTag === filter)
      .length;
  };

  const visibleTracks =
    speedFilter === "All"
      ? searchMatchedTracks
      : searchMatchedTracks.filter((track) => track.speedTag === speedFilter);

  return (
    <section aria-labelledby="trending-audios-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="trending-audios-heading"
              className="text-lg font-semibold tracking-[-0.02em] text-zinc-100 sm:text-xl"
            >
              Trending Edit Audios
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-400">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  error ? "bg-rose-400" : "bg-emerald-400"
                }`}
              />
              {error ? "Unavailable" : "YouTube Live · 6h"}
            </span>
          </div>
          <p className="text-[13px] text-zinc-400">
            Phonk, Montagem &amp; Brazilian Funk cuts from the last 30 days
            <span className="mx-1.5 text-zinc-700">/</span>
            <span className="font-mono tabular-nums text-zinc-300">
              {visibleTracks.length}
            </span>{" "}
            {visibleTracks.length === 1 ? "track" : "tracks"}
          </p>
        </div>
      </div>

      {error ? (
        <div className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-[#111113] p-5 text-sm text-zinc-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="space-y-1">
            <p className="font-medium text-zinc-100">
              Could not load live YouTube audios
            </p>
            <p className="text-xs text-zinc-400">{error}</p>
          </div>
        </div>
      ) : (
        <>
          {/* Speed Tag Filter Bar */}
          <div
            role="tablist"
            aria-label="Filter edit audios by playback speed"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SPEED_FILTER_OPTIONS.map((option) => {
              const isActive = speedFilter === option;
              const count = countForFilter(option);
              const styleDot =
                option === "All" ? null : SPEED_TAG_STYLES[option].dot;

              return (
                <button
                  key={option}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => onSpeedFilterChange(option)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    isActive
                      ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                      : "border-zinc-800 bg-[#111113] text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                  }`}
                >
                  {styleDot && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isActive ? "bg-zinc-950" : styleDot
                      }`}
                    />
                  )}
                  <span>{option}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      isActive ? "text-zinc-600" : "text-zinc-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Audio Cards Grid */}
          {visibleTracks.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-800 bg-[#111113] px-6 py-12 text-center">
              <div className="space-y-1">
                <p className="text-sm font-medium text-zinc-200">
                  No audio tracks match this filter
                </p>
                <p className="text-xs text-zinc-500">
                  Switch speed tags or clear your search query.
                </p>
              </div>
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 2xl:grid-cols-5">
              {visibleTracks.map((track, index) => {
                const isSelected = track.id === selectedAudioId;
                const speedStyle = SPEED_TAG_STYLES[track.speedTag];

                return (
                  <article
                    key={track.id}
                    className={`group flex flex-col overflow-hidden rounded-xl border bg-[#111113] transition-colors duration-150 ${
                      isSelected
                        ? "border-zinc-200 ring-1 ring-zinc-200/30"
                        : "border-zinc-800/90 hover:border-zinc-600"
                    }`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden border-b border-zinc-800/80 bg-zinc-950">
                      <MediaImage
                        src={track.thumbnail}
                        alt={track.title}
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1536px) 22vw, 18vw"
                        fallbackLabel={track.title}
                        variant="audio"
                        loading={index < 5 ? "eager" : "lazy"}
                        className="transition-opacity duration-200 group-hover:opacity-90"
                      />
                      <span
                        className={`absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-medium ${speedStyle.badge}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${speedStyle.dot}`}
                        />
                        {track.speedTag}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col gap-3 p-3">
                      <div className="space-y-1">
                        <h3
                          className="line-clamp-2 text-[13px] font-medium leading-snug text-zinc-100"
                          title={track.title}
                        >
                          {track.title}
                        </h3>
                        <p
                          className="truncate text-[11px] text-zinc-500"
                          title={track.channel}
                        >
                          {track.channel}
                          <span className="mx-1 text-zinc-700">·</span>
                          {track.genre === "Brazilian Funk"
                            ? "Funk"
                            : track.genre}
                        </p>
                      </div>

                      <div className="mt-auto flex flex-col gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectAudio(track)}
                          className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors duration-150 ${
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
                              <span>Use in Idea</span>
                            </>
                          )}
                        </button>

                        <a
                          href={track.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-800/90 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 transition-colors duration-150 hover:border-zinc-700 hover:text-zinc-100"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          <span>Open on YouTube</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
