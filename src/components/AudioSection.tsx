"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  AUDIO_TYPE_PRESETS,
  CHART_REGIONS,
  formatAgeShort,
  formatDuration,
  MIN_VIEW_OPTIONS,
  TRENDING_WINDOWS,
} from "@/lib/audioOptions";
import {
  formatCompactNumber,
  isLikelyMemeOrEditVideo,
  normalizeTextForMatching,
  SPEED_FILTER_OPTIONS,
  SPEED_TAG_STYLES,
} from "@/lib/speedTag";
import type {
  AudioMode,
  AudioSortMode,
  AudioTrack,
  AudioTypePreset,
  ChartRegion,
  SpeedFilter,
  TrendingWindowDays,
} from "@/lib/types";
import { MediaImage } from "./MediaImage";
import { AudioCardSkeleton } from "./Skeletons";

interface AudioSectionProps {
  tracks: AudioTrack[];
  updatedAt: string;
  error?: string;
  isLoading: boolean;
  loadingLabel?: string | null;
  audioMode: AudioMode;
  onAudioModeChange: (mode: AudioMode) => void;
  chartRegion: ChartRegion;
  onChartRegionChange: (region: ChartRegion) => void;
  typePreset: AudioTypePreset;
  onTypePresetChange: (preset: AudioTypePreset) => void;
  windowDays: TrendingWindowDays;
  onWindowDaysChange: (days: TrendingWindowDays) => void;
  sortMode: AudioSortMode;
  onSortModeChange: (sort: AudioSortMode) => void;
  minViews: number;
  onMinViewsChange: (value: number) => void;
  tracksOnly: boolean;
  onTracksOnlyChange: (value: boolean) => void;
  customAudioQuery: string;
  onCustomAudioSearch: (query: string) => void;
  onClearCustomAudioQuery: () => void;
  searchQuery: string;
  speedFilter: SpeedFilter;
  onSpeedFilterChange: (filter: SpeedFilter) => void;
  selectedAudioId: string | null;
  onSelectAudio: (track: AudioTrack) => void;
  onResetFilters: () => void;
}

const SKELETON_COUNT = 10;

export function AudioSection({
  tracks,
  updatedAt,
  error,
  isLoading,
  loadingLabel,
  audioMode,
  onAudioModeChange,
  chartRegion,
  onChartRegionChange,
  typePreset,
  onTypePresetChange,
  windowDays,
  onWindowDaysChange,
  sortMode,
  onSortModeChange,
  minViews,
  onMinViewsChange,
  tracksOnly,
  onTracksOnlyChange,
  customAudioQuery,
  onCustomAudioSearch,
  onClearCustomAudioQuery,
  searchQuery,
  speedFilter,
  onSpeedFilterChange,
  selectedAudioId,
  onSelectAudio,
  onResetFilters,
}: AudioSectionProps) {
  const [searchDraft, setSearchDraft] = useState(customAudioQuery);

  const referenceNowMs = Date.parse(updatedAt);
  const normalizedQuery = normalizeTextForMatching(searchQuery).toLowerCase();
  const activeRegionLabel =
    CHART_REGIONS.find((region) => region.code === chartRegion)?.label ??
    chartRegion;
  const activePresetLabel =
    AUDIO_TYPE_PRESETS.find((preset) => preset.id === typePreset)?.label ??
    "All Types";

  const baseFilteredTracks = tracks.filter((track) => {
    if (audioMode === "edit-audios") {
      if (minViews > 0 && (track.viewCount ?? 0) < minViews) {
        return false;
      }
      if (tracksOnly && isLikelyMemeOrEditVideo(track.title)) {
        return false;
      }
    }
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
    if (filter === "All") return baseFilteredTracks.length;
    return baseFilteredTracks.filter((track) => track.speedTag === filter)
      .length;
  };

  const unsortedVisibleTracks =
    audioMode === "edit-audios" && speedFilter !== "All"
      ? baseFilteredTracks.filter((track) => track.speedTag === speedFilter)
      : baseFilteredTracks;

  const visibleTracks =
    audioMode === "edit-audios"
      ? [...unsortedVisibleTracks].sort((a, b) =>
          sortMode === "views"
            ? (b.viewCount ?? 0) - (a.viewCount ?? 0)
            : (b.viewsPerDay ?? b.viewCount ?? 0) -
              (a.viewsPerDay ?? a.viewCount ?? 0),
        )
      : unsortedVisibleTracks;

  const statusDotClass = isLoading
    ? "bg-zinc-400"
    : error
      ? "bg-rose-400"
      : "bg-emerald-400";

  const statusText = isLoading
    ? `Loading · ${loadingLabel ?? (audioMode === "edit-audios" ? `${windowDays}d` : activeRegionLabel)}`
    : error
      ? "Unavailable"
      : audioMode === "charts"
        ? `YT Charts · ${activeRegionLabel}`
        : audioMode === "top-songs"
          ? `Apple Music · ${activeRegionLabel}`
          : `YouTube Live · ${windowDays}d`;

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchDraft.trim();
    if (!trimmed) {
      if (customAudioQuery) {
        onClearCustomAudioQuery();
      }
      return;
    }
    onCustomAudioSearch(trimmed);
  };

  const handleClearQuery = () => {
    setSearchDraft("");
    onClearCustomAudioQuery();
  };

  const handleSelectPreset = (presetId: AudioTypePreset) => {
    setSearchDraft("");
    onTypePresetChange(presetId);
  };

  const hasActiveSearchDraft = searchDraft.trim().length > 0;
  const isEmptyFromCustomSearch =
    audioMode === "edit-audios" &&
    Boolean(customAudioQuery) &&
    tracks.length === 0;
  const isRegionMode = audioMode === "charts" || audioMode === "top-songs";

  return (
    <section aria-labelledby="trending-audios-heading" className="space-y-4">
      {/* Header + Mode Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800/80 pb-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="trending-audios-heading"
              className="text-lg font-semibold tracking-[-0.02em] text-zinc-100 sm:text-xl"
            >
              {audioMode === "charts"
                ? "YouTube Music Charts"
                : audioMode === "top-songs"
                  ? "Top Songs Chart"
                  : "Trending Edit Audios"}
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-400">
              <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass}`} />
              <span>{statusText}</span>
            </span>
          </div>
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-zinc-400">
            <span>
              {audioMode === "charts"
                ? "Most popular music videos trending on YouTube"
                : audioMode === "top-songs"
                  ? "Apple Music most-played songs chart (keyless)"
                  : sortMode === "trending"
                    ? "Ranked by views/day velocity to surface spikes right now"
                    : "Ranked by total views across the selected window"}
            </span>
            {audioMode === "edit-audios" && customAudioQuery ? (
              <span className="inline-flex items-center rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                {customAudioQuery}
              </span>
            ) : audioMode === "edit-audios" && typePreset !== "all" ? (
              <span className="inline-flex items-center rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                {activePresetLabel}
              </span>
            ) : null}
            <span className="text-zinc-700">/</span>
            {isLoading ? (
              <span className="font-mono text-zinc-500">Loading...</span>
            ) : (
              <span>
                <span className="font-mono tabular-nums text-zinc-300">
                  {visibleTracks.length}
                </span>{" "}
                {visibleTracks.length === 1 ? "track" : "tracks"}
              </span>
            )}
          </p>
        </div>

        {/* Segmented Mode Switcher */}
        <div
          role="tablist"
          aria-label="Audio source mode"
          className="inline-flex shrink-0 flex-wrap items-center rounded-lg border border-zinc-800 bg-[#111113] p-0.5"
        >
          <button
            role="tab"
            type="button"
            aria-selected={audioMode === "edit-audios"}
            onClick={() => onAudioModeChange("edit-audios")}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
              audioMode === "edit-audios"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Edit Audios
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={audioMode === "charts"}
            onClick={() => onAudioModeChange("charts")}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
              audioMode === "charts"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            YouTube Charts
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={audioMode === "top-songs"}
            onClick={() => onAudioModeChange("top-songs")}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
              audioMode === "top-songs"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Top Songs
          </button>
        </div>
      </div>

      {/* Mode-Specific Controls */}
      {audioMode === "edit-audios" ? (
        <div className="space-y-3">
          {/* Type Preset Pills + Velocity Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Filter edit audios by sound type"
              className="flex flex-wrap items-center gap-1.5"
            >
              {AUDIO_TYPE_PRESETS.map((preset) => {
                const isActive = !customAudioQuery && typePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`inline-flex cursor-pointer items-center rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      isActive
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : "border-zinc-800 bg-[#111113] text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Trending Window / Sort / Threshold / Tracks Only */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                role="group"
                aria-label="Time window"
                className="inline-flex items-center rounded-lg border border-zinc-800 bg-[#111113] p-0.5"
              >
                {TRENDING_WINDOWS.map((win) => {
                  const isActive = windowDays === win.days;
                  return (
                    <button
                      key={win.days}
                      type="button"
                      onClick={() => onWindowDaysChange(win.days)}
                      className={`cursor-pointer rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
                        isActive
                          ? "bg-zinc-100 text-zinc-950"
                          : "text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      {win.label}
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label="Sort order"
                className="inline-flex items-center rounded-lg border border-zinc-800 bg-[#111113] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => onSortModeChange("trending")}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    sortMode === "trending"
                      ? "bg-zinc-100 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  Velocity
                </button>
                <button
                  type="button"
                  onClick={() => onSortModeChange("views")}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    sortMode === "views"
                      ? "bg-zinc-100 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  Views
                </button>
              </div>

              <label htmlFor="min-views-filter" className="sr-only">
                Minimum views
              </label>
              <select
                id="min-views-filter"
                value={minViews}
                onChange={(event) =>
                  onMinViewsChange(Number.parseInt(event.target.value, 10))
                }
                className="cursor-pointer rounded-lg border border-zinc-800 bg-[#111113] px-2.5 py-1.5 font-mono text-[11px] text-zinc-300 transition-colors focus:border-zinc-600 focus:outline-none"
              >
                {MIN_VIEW_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                aria-pressed={tracksOnly}
                onClick={() => onTracksOnlyChange(!tracksOnly)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  tracksOnly
                    ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                    : "border-zinc-800 bg-[#111113] text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                }`}
              >
                Tracks Only
              </button>
            </div>
          </div>

          {/* Custom YouTube Search Form */}
          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={handleSearchSubmit}
              className="flex w-full max-w-xl items-center gap-2"
              role="search"
              aria-label="Search YouTube for a specific sound or edit audio type"
            >
              <label htmlFor="custom-youtube-search" className="sr-only">
                Search a specific sound or type on YouTube
              </label>
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  id="custom-youtube-search"
                  type="text"
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
                  placeholder="Search a specific sound/type on YouTube (e.g. jumpstyle, phonk brazil)..."
                  className="w-full rounded-lg border border-zinc-800 bg-[#111113] py-1.5 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!hasActiveSearchDraft}
                className={`inline-flex shrink-0 items-center rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                  hasActiveSearchDraft
                    ? "cursor-pointer border-zinc-100 bg-zinc-100 text-zinc-950 hover:bg-zinc-200"
                    : "cursor-not-allowed border-zinc-800 bg-[#111113] text-zinc-500"
                }`}
              >
                Search
              </button>
            </form>

            {customAudioQuery && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300">
                <span className="text-zinc-500">Query:</span>
                <span className="max-w-[180px] truncate font-mono text-[11px] text-zinc-100">
                  {customAudioQuery}
                </span>
                <button
                  type="button"
                  onClick={handleClearQuery}
                  aria-label={`Clear YouTube search ${customAudioQuery}`}
                  className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
          </div>

          {/* Speed Tag Filter Bar */}
          {!error && (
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
                      {isLoading ? "–" : count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Region Switcher Pills (shared by YouTube Charts & Apple Music Top Songs) */
        <div
          role="tablist"
          aria-label="Select chart region"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CHART_REGIONS.map((region) => {
            const isActive = chartRegion === region.code;
            return (
              <button
                key={region.code}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onChartRegionChange(region.code)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                  isActive
                    ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                    : "border-zinc-800 bg-[#111113] text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                }`}
              >
                <span>{region.label}</span>
                <span
                  className={`font-mono text-[10px] ${
                    isActive ? "text-zinc-600" : "text-zinc-500"
                  }`}
                >
                  {region.code}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Results State */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Loading audio tracks"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 2xl:grid-cols-5"
        >
          {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
            <AudioCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-zinc-800 bg-[#111113] p-5 text-sm text-zinc-300">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div className="space-y-1">
              <p className="font-medium text-zinc-100">
                {audioMode === "charts"
                  ? `Could not load YouTube Charts (${activeRegionLabel})`
                  : audioMode === "top-songs"
                    ? `Could not load Top Songs (${activeRegionLabel})`
                    : "Could not load live YouTube audios"}
              </p>
              <p className="text-xs text-zinc-400">{error}</p>
            </div>
          </div>
          {audioMode === "edit-audios" && customAudioQuery && (
            <button
              type="button"
              onClick={handleClearQuery}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Back to {activePresetLabel}
            </button>
          )}
        </div>
      ) : visibleTracks.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-800 bg-[#111113] px-6 py-12 text-center">
          <div className="space-y-1">
            <p className="text-sm font-medium text-zinc-200">
              {isEmptyFromCustomSearch
                ? `No YouTube videos found for "${customAudioQuery}"`
                : "No audio tracks match these filters"}
            </p>
            <p className="text-xs text-zinc-500">
              {isEmptyFromCustomSearch
                ? "Try another keyword or return to the selected preset."
                : "Lower the minimum views threshold, widen the time window, or turn off Tracks Only."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isEmptyFromCustomSearch) {
                handleClearQuery();
              } else {
                setSearchDraft("");
                onResetFilters();
              }
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isEmptyFromCustomSearch
              ? `Back to ${activePresetLabel}`
              : "Reset Filters"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 2xl:grid-cols-5">
          {visibleTracks.map((track, index) => {
            const isSelected = track.id === selectedAudioId;
            const speedStyle = SPEED_TAG_STYLES[track.speedTag];
            const durationLabel = formatDuration(track.durationSeconds);
            const genreLabel =
              track.genre === "Brazilian Funk" ? "Funk" : track.genre;
            const viewCountLabel =
              track.viewCount !== undefined &&
              Number.isFinite(track.viewCount) &&
              track.viewCount >= 0
                ? formatCompactNumber(track.viewCount)
                : null;
            const velocityLabel =
              audioMode === "edit-audios" &&
              track.viewsPerDay !== undefined &&
              Number.isFinite(track.viewsPerDay) &&
              track.viewsPerDay > 0
                ? `${formatCompactNumber(track.viewsPerDay)}/d`
                : null;
            const ageLabel =
              audioMode === "edit-audios" && Number.isFinite(referenceNowMs)
                ? formatAgeShort(track.publishedAt, referenceNowMs)
                : null;
            const isAppleTrack = track.id.startsWith("apple-");

            return (
              <article
                key={track.id}
                className={`group flex flex-col overflow-hidden rounded-xl border bg-[#111113] transition-colors duration-150 ${
                  isSelected
                    ? "border-zinc-200 ring-1 ring-zinc-200/30"
                    : "border-zinc-800/90 hover:border-zinc-600"
                }`}
              >
                <div
                  className={`relative w-full overflow-hidden border-b border-zinc-800/80 bg-zinc-950 ${
                    isAppleTrack ? "aspect-square" : "aspect-video"
                  }`}
                >
                  <MediaImage
                    src={track.thumbnail}
                    alt={track.title}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1536px) 22vw, 18vw"
                    fallbackLabel={track.title}
                    variant="audio"
                    loading={index < 5 ? "eager" : "lazy"}
                    className="transition-opacity duration-200 group-hover:opacity-90"
                  />
                  {isRegionMode ? (
                    <span className="absolute left-2 top-2 rounded-md border border-zinc-700/80 bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-zinc-200">
                      #{index + 1}
                    </span>
                  ) : (
                    <span
                      className={`absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-medium ${speedStyle.badge}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${speedStyle.dot}`}
                      />
                      {track.speedTag}
                    </span>
                  )}
                  {durationLabel && (
                    <span className="absolute bottom-2 right-2 rounded-md border border-zinc-700/80 bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-zinc-200">
                      {durationLabel}
                    </span>
                  )}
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
                      title={`${track.channel} · ${genreLabel}`}
                    >
                      {track.channel}
                      <span className="mx-1 text-zinc-700">·</span>
                      {genreLabel}
                    </p>
                    {(velocityLabel || viewCountLabel) && (
                      <p className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] tabular-nums text-zinc-400">
                        {velocityLabel && (
                          <span className="text-zinc-200">{velocityLabel}</span>
                        )}
                        {velocityLabel && viewCountLabel && (
                          <span className="text-zinc-700">·</span>
                        )}
                        {viewCountLabel && <span>{viewCountLabel} views</span>}
                        {ageLabel && (
                          <>
                            <span className="text-zinc-700">·</span>
                            <span className="text-zinc-500">{ageLabel}</span>
                          </>
                        )}
                      </p>
                    )}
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
                      <span>
                        {isAppleTrack ? "Open on Apple Music" : "Open on YouTube"}
                      </span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
