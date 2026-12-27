"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { Bookmark, Radar, Search, Shuffle, SlidersHorizontal, X } from "lucide-react";
import { AUDIO_TYPE_PRESETS, CHART_REGIONS } from "@/lib/audioOptions";
import { EDIT_STYLES, pickRecommendedStyle } from "@/lib/ideaTemplates";
import type {
  AudioMode,
  AudioResponse,
  AudioSortMode,
  AudioTrack,
  AudioTypePreset,
  CharacterItem,
  CharacterResponse,
  ChartRegion,
  SavedIdea,
  SpeedFilter,
  TrendingWindowDays,
} from "@/lib/types";
import { AudioSection } from "./AudioSection";
import { CharacterSection } from "./CharacterSection";
import { IdeaGenerator } from "./IdeaGenerator";

const SAVED_IDEAS_STORAGE_KEY = "whats-trending:saved-ideas:v1";
const EMPTY_SAVED_IDEAS: SavedIdea[] = [];
const savedIdeasListeners = new Set<() => void>();
let cachedRawIdeas: string | null | undefined;
let cachedParsedIdeas: SavedIdea[] = EMPTY_SAVED_IDEAS;

function subscribeSavedIdeas(listener: () => void): () => void {
  savedIdeasListeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SAVED_IDEAS_STORAGE_KEY || event.key === null) {
      cachedRawIdeas = undefined;
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    savedIdeasListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSavedIdeasSnapshot(): SavedIdea[] {
  try {
    const raw = window.localStorage.getItem(SAVED_IDEAS_STORAGE_KEY);
    if (raw === cachedRawIdeas) {
      return cachedParsedIdeas;
    }
    cachedRawIdeas = raw;
    if (!raw) {
      cachedParsedIdeas = EMPTY_SAVED_IDEAS;
      return cachedParsedIdeas;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedParsedIdeas = Array.isArray(parsed)
      ? (parsed as SavedIdea[])
      : EMPTY_SAVED_IDEAS;
    return cachedParsedIdeas;
  } catch {
    cachedRawIdeas = null;
    cachedParsedIdeas = EMPTY_SAVED_IDEAS;
    return cachedParsedIdeas;
  }
}

function getSavedIdeasServerSnapshot(): SavedIdea[] {
  return EMPTY_SAVED_IDEAS;
}

function writeSavedIdeasStore(next: SavedIdea[]): boolean {
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(SAVED_IDEAS_STORAGE_KEY, serialized);
    cachedRawIdeas = serialized;
    cachedParsedIdeas = next;
    savedIdeasListeners.forEach((listener) => listener());
    return true;
  } catch {
    return false;
  }
}

interface AudioRequestParams {
  mode: AudioMode;
  region: ChartRegion;
  typePreset: AudioTypePreset;
  windowDays: TrendingWindowDays;
  customQuery: string;
}

function buildAudioCacheKey(params: AudioRequestParams): string {
  if (params.mode === "charts" || params.mode === "top-songs") {
    return `${params.mode}|${params.region}|||`;
  }
  const normalizedQuery = params.customQuery.trim().toLowerCase();
  if (normalizedQuery) {
    return `edit-audios||${params.windowDays}||${normalizedQuery}`;
  }
  return `edit-audios|${params.typePreset}|${params.windowDays}||`;
}

function getAudioRequestLabel(params: AudioRequestParams): string {
  if (params.mode === "charts" || params.mode === "top-songs") {
    return (
      CHART_REGIONS.find((region) => region.code === params.region)?.label ??
      params.region
    );
  }
  if (params.customQuery.trim()) {
    return `Search · ${params.windowDays}d`;
  }
  const presetLabel =
    AUDIO_TYPE_PRESETS.find((preset) => preset.id === params.typePreset)
      ?.label ?? "Edit Audios";
  return `${presetLabel} · ${params.windowDays}d`;
}

interface DashboardClientProps {
  audioData: AudioResponse;
  animeData: CharacterResponse;
}

export function DashboardClient({ audioData, animeData }: DashboardClientProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const audioCacheRef = useRef<Map<string, AudioResponse> | null>(null);
  const audioAbortRef = useRef<AbortController | null>(null);
  const charCacheRef = useRef<Map<string, CharacterResponse> | null>(null);
  const charAbortRef = useRef<AbortController | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [speedFilter, setSpeedFilter] = useState<SpeedFilter>("All");

  const [audioMode, setAudioMode] = useState<AudioMode>(
    audioData.mode ?? "edit-audios",
  );
  const [chartRegion, setChartRegion] = useState<ChartRegion>(
    audioData.region ?? "IN",
  );
  const [typePreset, setTypePreset] = useState<AudioTypePreset>(
    audioData.typePreset ?? "all",
  );
  const [windowDays, setWindowDays] = useState<TrendingWindowDays>(
    audioData.windowDays ?? 7,
  );
  const [sortMode, setSortMode] = useState<AudioSortMode>(
    audioData.sort ?? "trending",
  );
  const [minViews, setMinViews] = useState<number>(0);
  const [tracksOnly, setTracksOnly] = useState<boolean>(false);
  const [customAudioQuery, setCustomAudioQuery] = useState<string>(
    audioData.query ?? "",
  );
  const [activeAudioResponse, setActiveAudioResponse] =
    useState<AudioResponse>(audioData);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioLoadingLabel, setAudioLoadingLabel] = useState<string | null>(
    null,
  );
  const [liveCharacterQuery, setLiveCharacterQuery] = useState("");
  const [activeCharacterResponse, setActiveCharacterResponse] =
    useState<CharacterResponse>(animeData);
  const [characterLoading, setCharacterLoading] = useState(false);

  const initialAudio = audioData.tracks[0] ?? null;
  const initialCharacter = animeData.characters[0] ?? null;

  const [selectedAudio, setSelectedAudio] = useState<AudioTrack | null>(
    initialAudio,
  );
  const [selectedCharacter, setSelectedCharacter] =
    useState<CharacterItem | null>(initialCharacter);
  const [selectedStyleId, setSelectedStyleId] = useState<string>(() =>
    initialAudio ? pickRecommendedStyle(initialAudio).id : EDIT_STYLES[0].id,
  );

  const savedIdeas = useSyncExternalStore(
    subscribeSavedIdeas,
    getSavedIdeasSnapshot,
    getSavedIdeasServerSnapshot,
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const allCharacters = activeCharacterResponse.characters;

  const selectedStyle = useMemo(
    () =>
      EDIT_STYLES.find((style) => style.id === selectedStyleId) ??
      EDIT_STYLES[0],
    [selectedStyleId],
  );

  const notify = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === "Escape") {
        setMobileDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      audioAbortRef.current?.abort();
      charAbortRef.current?.abort();
    };
  }, []);

  const getCharCache = () => {
    if (!charCacheRef.current) {
      charCacheRef.current = new Map<string, CharacterResponse>();
    }
    return charCacheRef.current;
  };

  const loadCharacters = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    const key = trimmed.toLowerCase();
    const cache = getCharCache();

    charAbortRef.current?.abort();
    charAbortRef.current = null;

    if (!trimmed) {
      setActiveCharacterResponse(animeData);
      setCharacterLoading(false);
      return;
    }

    const cached = cache.get(key);
    if (cached) {
      setActiveCharacterResponse(cached);
      setCharacterLoading(false);
      return;
    }

    const controller = new AbortController();
    charAbortRef.current = controller;
    setCharacterLoading(true);

    try {
      const response = await fetch(
        `/api/characters?q=${encodeURIComponent(trimmed)}`,
        { signal: controller.signal },
      );
      if (charAbortRef.current !== controller) return;

      const payload = (await response.json()) as Partial<CharacterResponse>;
      if (charAbortRef.current !== controller) return;

      const nextResponse: CharacterResponse = {
        characters: Array.isArray(payload.characters) ? payload.characters : [],
        updatedAt: payload.updatedAt ?? new Date().toISOString(),
        error:
          payload.error ??
          (!response.ok
            ? `Request failed with status ${response.status}`
            : undefined),
      };

      if (!nextResponse.error) {
        cache.set(key, nextResponse);
      }

      setActiveCharacterResponse(nextResponse);
    } catch (error) {
      if (
        (error instanceof DOMException && error.name === "AbortError") ||
        charAbortRef.current !== controller
      ) {
        return;
      }
      setActiveCharacterResponse({
        characters: [],
        updatedAt: new Date().toISOString(),
        error:
          error instanceof Error
            ? error.message
            : "Network error while searching AniList.",
      });
    } finally {
      if (charAbortRef.current === controller) {
        charAbortRef.current = null;
        setCharacterLoading(false);
      }
    }
  };

  const getAudioCache = () => {
    if (!audioCacheRef.current) {
      audioCacheRef.current = new Map<string, AudioResponse>();
    }
    if (!audioData.error) {
      const initialKey = buildAudioCacheKey({
        mode: audioData.mode ?? "edit-audios",
        region: audioData.region ?? "IN",
        typePreset: audioData.typePreset ?? "all",
        windowDays: audioData.windowDays ?? 7,
        customQuery: audioData.query ?? "",
      });
      if (!audioCacheRef.current.has(initialKey)) {
        audioCacheRef.current.set(initialKey, audioData);
      }
    }
    return audioCacheRef.current;
  };

  const loadAudioFeed = async (params: AudioRequestParams) => {
    const trimmedQuery = params.customQuery.trim();
    const normalizedParams: AudioRequestParams = {
      ...params,
      customQuery: trimmedQuery,
    };
    const cacheKey = buildAudioCacheKey(normalizedParams);
    const cache = getAudioCache();

    audioAbortRef.current?.abort();
    audioAbortRef.current = null;

    if (
      normalizedParams.mode === "edit-audios" &&
      normalizedParams.typePreset === "all" &&
      normalizedParams.windowDays === (audioData.windowDays ?? 7) &&
      !normalizedParams.customQuery &&
      !audioData.error
    ) {
      setActiveAudioResponse(audioData);
      setAudioLoading(false);
      setAudioLoadingLabel(null);
      return;
    }

    const cached = cache.get(cacheKey);
    if (cached) {
      setActiveAudioResponse(cached);
      setAudioLoading(false);
      setAudioLoadingLabel(null);
      return;
    }

    const controller = new AbortController();
    audioAbortRef.current = controller;
    setAudioLoading(true);
    setAudioLoadingLabel(getAudioRequestLabel(normalizedParams));

    const searchParams = new URLSearchParams({
      mode: normalizedParams.mode,
    });
    if (
      normalizedParams.mode === "charts" ||
      normalizedParams.mode === "top-songs"
    ) {
      searchParams.set("region", normalizedParams.region);
    } else {
      searchParams.set("days", String(normalizedParams.windowDays));
      if (normalizedParams.customQuery) {
        searchParams.set("q", normalizedParams.customQuery);
      } else {
        searchParams.set("type", normalizedParams.typePreset);
      }
    }

    try {
      const response = await fetch(`/api/youtube?${searchParams.toString()}`, {
        signal: controller.signal,
      });
      if (audioAbortRef.current !== controller) return;

      const payload = (await response.json()) as Partial<AudioResponse>;
      if (audioAbortRef.current !== controller) return;

      const nextResponse: AudioResponse = {
        tracks: Array.isArray(payload.tracks) ? payload.tracks : [],
        mode: payload.mode ?? normalizedParams.mode,
        region: payload.region ?? normalizedParams.region,
        typePreset: payload.typePreset ?? normalizedParams.typePreset,
        windowDays: payload.windowDays ?? normalizedParams.windowDays,
        sort: payload.sort ?? sortMode,
        query: payload.query ?? (normalizedParams.customQuery || undefined),
        updatedAt: payload.updatedAt ?? new Date().toISOString(),
        error:
          payload.error ??
          (!response.ok
            ? `Request failed with status ${response.status}`
            : undefined),
      };

      if (!nextResponse.error) {
        cache.set(cacheKey, nextResponse);
      }

      setActiveAudioResponse(nextResponse);
    } catch (error) {
      if (
        (error instanceof DOMException && error.name === "AbortError") ||
        audioAbortRef.current !== controller
      ) {
        return;
      }

      setActiveAudioResponse({
        tracks: [],
        mode: normalizedParams.mode,
        region: normalizedParams.region,
        typePreset: normalizedParams.typePreset,
        windowDays: normalizedParams.windowDays,
        query: normalizedParams.customQuery || undefined,
        updatedAt: new Date().toISOString(),
        error:
          error instanceof Error
            ? error.message
            : "Network error while fetching audio feed.",
      });
    } finally {
      if (audioAbortRef.current === controller) {
        audioAbortRef.current = null;
        setAudioLoading(false);
        setAudioLoadingLabel(null);
      }
    }
  };

  const handleAudioModeChange = (nextMode: AudioMode) => {
    if (nextMode === audioMode && !audioLoading && !activeAudioResponse.error) {
      return;
    }
    setAudioMode(nextMode);
    void loadAudioFeed({
      mode: nextMode,
      region: chartRegion,
      typePreset,
      windowDays,
      customQuery: customAudioQuery,
    });
  };

  const handleChartRegionChange = (nextRegion: ChartRegion) => {
    const targetMode: AudioMode =
      audioMode === "top-songs" ? "top-songs" : "charts";
    if (
      audioMode === targetMode &&
      nextRegion === chartRegion &&
      !audioLoading &&
      !activeAudioResponse.error
    ) {
      return;
    }
    setAudioMode(targetMode);
    setChartRegion(nextRegion);
    void loadAudioFeed({
      mode: targetMode,
      region: nextRegion,
      typePreset,
      windowDays,
      customQuery: customAudioQuery,
    });
  };

  const handleTypePresetChange = (nextPreset: AudioTypePreset) => {
    if (
      audioMode === "edit-audios" &&
      nextPreset === typePreset &&
      !customAudioQuery &&
      !audioLoading &&
      !activeAudioResponse.error
    ) {
      return;
    }
    setAudioMode("edit-audios");
    setTypePreset(nextPreset);
    setCustomAudioQuery("");
    void loadAudioFeed({
      mode: "edit-audios",
      region: chartRegion,
      typePreset: nextPreset,
      windowDays,
      customQuery: "",
    });
  };

  const handleWindowDaysChange = (nextDays: TrendingWindowDays) => {
    if (
      audioMode === "edit-audios" &&
      nextDays === windowDays &&
      !audioLoading &&
      !activeAudioResponse.error
    ) {
      return;
    }
    setAudioMode("edit-audios");
    setWindowDays(nextDays);
    void loadAudioFeed({
      mode: "edit-audios",
      region: chartRegion,
      typePreset,
      windowDays: nextDays,
      customQuery: customAudioQuery,
    });
  };

  const handleGlobalSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      handleClearGlobalSearch();
      return;
    }
    setAudioMode("edit-audios");
    setCustomAudioQuery(trimmed);
    setLiveCharacterQuery(trimmed);
    void loadAudioFeed({
      mode: "edit-audios",
      region: chartRegion,
      typePreset,
      windowDays,
      customQuery: trimmed,
    });
    void loadCharacters(trimmed);
  };

  const handleClearGlobalSearch = () => {
    setSearchQuery("");
    setCustomAudioQuery("");
    setLiveCharacterQuery("");
    setAudioMode("edit-audios");
    void loadAudioFeed({
      mode: "edit-audios",
      region: chartRegion,
      typePreset,
      windowDays,
      customQuery: "",
    });
    void loadCharacters("");
  };

  const handleClearCustomAudioQuery = () => {
    setCustomAudioQuery("");
    if (searchQuery.trim().toLowerCase() === customAudioQuery.trim().toLowerCase()) {
      setSearchQuery("");
    }
    setAudioMode("edit-audios");
    void loadAudioFeed({
      mode: "edit-audios",
      region: chartRegion,
      typePreset,
      windowDays,
      customQuery: "",
    });
  };

  const handleClearCharacterQuery = () => {
    setLiveCharacterQuery("");
    if (
      searchQuery.trim().toLowerCase() === liveCharacterQuery.trim().toLowerCase()
    ) {
      setSearchQuery("");
    }
    void loadCharacters("");
  };

  const persistIdeas = (next: SavedIdea[]) => {
    if (!writeSavedIdeasStore(next)) {
      notify("Storage full — could not persist saved ideas");
    }
  };

  const comboKey =
    selectedCharacter && selectedAudio
      ? `${selectedCharacter.id}__${selectedAudio.id}__${selectedStyle.id}`
      : null;

  const isCurrentSaved = comboKey
    ? savedIdeas.some((idea) => idea.id === comboKey)
    : false;

  const handleSelectAudio = (track: AudioTrack) => {
    setSelectedAudio(track);
    setSelectedStyleId(pickRecommendedStyle(track).id);
    notify(`Audio selected: ${track.title}`);
  };

  const handleSelectCharacter = (character: CharacterItem) => {
    setSelectedCharacter(character);
    notify(`Character selected: ${character.name}`);
  };

  const handleCycleStyle = () => {
    const idx = EDIT_STYLES.findIndex((s) => s.id === selectedStyle.id);
    const nextStyle = EDIT_STYLES[(idx + 1) % EDIT_STYLES.length];
    setSelectedStyleId(nextStyle.id);
  };

  const handleGenerateRandom = () => {
    const availableTracks = activeAudioResponse.tracks;
    if (availableTracks.length === 0 || allCharacters.length === 0) return;

    const audioPool =
      audioMode === "edit-audios" && speedFilter !== "All"
        ? availableTracks.filter((t) => t.speedTag === speedFilter)
        : availableTracks;
    const usableAudios = audioPool.length > 0 ? audioPool : availableTracks;

    let nextAudio = usableAudios[Math.floor(Math.random() * usableAudios.length)];
    if (usableAudios.length > 1 && nextAudio.id === selectedAudio?.id) {
      nextAudio =
        usableAudios[
          (usableAudios.indexOf(nextAudio) + 1) % usableAudios.length
        ];
    }

    let nextChar =
      allCharacters[Math.floor(Math.random() * allCharacters.length)];
    if (allCharacters.length > 1 && nextChar.id === selectedCharacter?.id) {
      nextChar =
        allCharacters[
          (allCharacters.indexOf(nextChar) + 1) % allCharacters.length
        ];
    }

    const recommended = pickRecommendedStyle(nextAudio);
    const randomStyle =
      Math.random() > 0.35
        ? recommended
        : EDIT_STYLES[Math.floor(Math.random() * EDIT_STYLES.length)];

    setSelectedAudio(nextAudio);
    setSelectedCharacter(nextChar);
    setSelectedStyleId(randomStyle.id);
    notify(`Rolled: ${nextChar.name} × ${nextAudio.title}`);
  };

  const handleSaveCurrent = (caption: string) => {
    if (!selectedCharacter || !selectedAudio || !comboKey) return;

    if (isCurrentSaved) {
      persistIdeas(savedIdeas.filter((idea) => idea.id !== comboKey));
      notify("Removed from saved ideas");
      return;
    }

    const newIdea: SavedIdea = {
      id: comboKey,
      character: selectedCharacter,
      audio: selectedAudio,
      styleName: selectedStyle.name,
      aspectRatio: selectedStyle.aspectRatio,
      length: selectedStyle.length,
      caption,
      savedAt: new Date().toISOString(),
    };

    persistIdeas([newIdea, ...savedIdeas]);
    notify("Saved to your browser");
  };

  const handleLoadIdea = (idea: SavedIdea) => {
    setSelectedCharacter(idea.character);
    setSelectedAudio(idea.audio);
    const matchedStyle = EDIT_STYLES.find((s) => s.name === idea.styleName);
    if (matchedStyle) {
      setSelectedStyleId(matchedStyle.id);
    }
    notify(`Loaded: ${idea.character.name} × ${idea.audio.title}`);
  };

  const handleDeleteIdea = (id: string) => {
    persistIdeas(savedIdeas.filter((idea) => idea.id !== id));
    notify("Removed saved idea");
  };

  const handleClearSaved = () => {
    persistIdeas([]);
    notify("Cleared saved ideas");
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-zinc-100">
      {/* Top Navigation / Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#0a0a0b]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:flex-nowrap sm:gap-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-950">
              <Radar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[15px] font-semibold leading-tight tracking-[-0.02em] text-zinc-100 sm:text-base">
                whats-trending
              </h1>
              <p className="truncate text-[11px] text-zinc-500">
                Trending Phonk, Funk &amp; Character Hype for Editors
              </p>
            </div>
          </div>

          {/* Unified Global Filter + Live Search Bar */}
          <form
            onSubmit={handleGlobalSearchSubmit}
            className="order-3 flex w-full items-center gap-2 sm:order-2 sm:max-w-md lg:max-w-xl"
            role="search"
            aria-label="Filter or search live on YouTube and AniList"
          >
            <label htmlFor="global-search" className="sr-only">
              Filter loaded items or press Enter to search live on YouTube and AniList
            </label>
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-500" />
              <input
                ref={searchInputRef}
                id="global-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type to filter, Enter to search YouTube & AniList live..."
                className="w-full rounded-lg border border-zinc-800 bg-[#111113] py-2 pl-9 pr-12 text-[13px] text-zinc-100 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus:outline-none"
              />
              {searchQuery || customAudioQuery || liveCharacterQuery ? (
                <button
                  type="button"
                  onClick={handleClearGlobalSearch}
                  className="absolute right-2 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 hidden rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline-block">
                  /
                </kbd>
              )}
            </div>
            <button
              type="submit"
              disabled={!searchQuery.trim()}
              className={`inline-flex shrink-0 items-center rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150 ${
                searchQuery.trim()
                  ? "cursor-pointer border-zinc-100 bg-zinc-100 text-zinc-950 hover:bg-white"
                  : "cursor-not-allowed border-zinc-800 bg-[#111113] text-zinc-500"
              }`}
            >
              Search
            </button>
          </form>

          {/* Actions */}
          <div className="order-2 flex shrink-0 items-center gap-2 sm:order-3">
            <button
              type="button"
              onClick={handleGenerateRandom}
              className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#111113] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:text-zinc-50 lg:inline-flex"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Random</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#111113] px-3 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-600 xl:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" />
              <span>Idea Lab</span>
              {savedIdeas.length > 0 && (
                <span className="font-mono text-[10px] tabular-nums text-zinc-400">
                  ({savedIdeas.length})
                </span>
              )}
            </button>

            <div
              className="hidden items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#111113] px-3 py-2 text-xs text-zinc-400 xl:inline-flex"
              title="Saved ideas stored locally in your browser"
            >
              <Bookmark className="h-3.5 w-3.5 text-zinc-500" />
              <span className="font-mono font-medium tabular-nums text-zinc-200">
                {savedIdeas.length}
              </span>
              <span>saved</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content + Sticky Idea Generator */}
      <main className="mx-auto grid max-w-[1600px] grid-cols-1 items-start gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="min-w-0 space-y-12">
          <AudioSection
            tracks={activeAudioResponse.tracks}
            updatedAt={activeAudioResponse.updatedAt}
            error={activeAudioResponse.error}
            isLoading={audioLoading}
            loadingLabel={audioLoadingLabel}
            audioMode={audioMode}
            onAudioModeChange={handleAudioModeChange}
            chartRegion={chartRegion}
            onChartRegionChange={handleChartRegionChange}
            typePreset={typePreset}
            onTypePresetChange={handleTypePresetChange}
            windowDays={windowDays}
            onWindowDaysChange={handleWindowDaysChange}
            sortMode={sortMode}
            onSortModeChange={setSortMode}
            minViews={minViews}
            onMinViewsChange={setMinViews}
            tracksOnly={tracksOnly}
            onTracksOnlyChange={setTracksOnly}
            customAudioQuery={customAudioQuery}
            onClearCustomAudioQuery={handleClearCustomAudioQuery}
            searchQuery={searchQuery}
            speedFilter={speedFilter}
            onSpeedFilterChange={setSpeedFilter}
            selectedAudioId={selectedAudio?.id ?? null}
            onSelectAudio={handleSelectAudio}
            onResetFilters={() => {
              setSpeedFilter("All");
              setMinViews(0);
              setTracksOnly(false);
              handleClearGlobalSearch();
            }}
          />

          <CharacterSection
            characters={activeCharacterResponse.characters}
            error={activeCharacterResponse.error}
            isLoading={characterLoading}
            activeQuery={liveCharacterQuery}
            onClearQuery={handleClearCharacterQuery}
            searchQuery={searchQuery}
            selectedCharacterId={selectedCharacter?.id ?? null}
            onSelectCharacter={handleSelectCharacter}
            onResetSearch={handleClearGlobalSearch}
          />
        </div>

        <IdeaGenerator
          selectedCharacter={selectedCharacter}
          selectedAudio={selectedAudio}
          selectedStyle={selectedStyle}
          onCycleStyle={handleCycleStyle}
          onGenerateRandom={handleGenerateRandom}
          savedIdeas={savedIdeas}
          isCurrentSaved={isCurrentSaved}
          onSaveCurrent={handleSaveCurrent}
          onLoadIdea={handleLoadIdea}
          onDeleteIdea={handleDeleteIdea}
          onClearSaved={handleClearSaved}
          mobileOpen={mobileDrawerOpen}
          onMobileClose={() => setMobileDrawerOpen(false)}
          onNotify={notify}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 text-xs text-zinc-500 sm:px-6 lg:px-8">
          <p>
            <span className="font-medium text-zinc-300">whats-trending</span> — built for short-form anime, movie &amp; gaming editors.
          </p>
          <p className="font-mono text-[11px] text-zinc-600">
            AniList (1h) · YouTube Data API v3 (6h) · Apple Music Charts (1h) · LocalStorage
          </p>
        </div>
      </footer>

      {/* Mobile Floating Drawer Trigger */}
      <button
        type="button"
        onClick={() => setMobileDrawerOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-200 bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 shadow-lg transition-colors hover:bg-white xl:hidden"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span>Idea Generator</span>
        {savedIdeas.length > 0 && (
          <span className="font-mono text-[10px] tabular-nums text-zinc-600">
            ({savedIdeas.length})
          </span>
        )}
      </button>

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-100 shadow-lg xl:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
