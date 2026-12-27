"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Bookmark, Radar, Search, Shuffle, SlidersHorizontal, X } from "lucide-react";
import { EDIT_STYLES, pickRecommendedStyle } from "@/lib/ideaTemplates";
import type {
  AudioResponse,
  AudioTrack,
  CharacterItem,
  CharacterResponse,
  SavedIdea,
  SpeedFilter,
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

interface DashboardClientProps {
  audioData: AudioResponse;
  animeData: CharacterResponse;
}

export function DashboardClient({ audioData, animeData }: DashboardClientProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [speedFilter, setSpeedFilter] = useState<SpeedFilter>("All");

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

  const allCharacters = animeData.characters;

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
    };
  }, []);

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
    if (audioData.tracks.length === 0 || allCharacters.length === 0) return;

    const audioPool =
      speedFilter === "All"
        ? audioData.tracks
        : audioData.tracks.filter((t) => t.speedTag === speedFilter);
    const usableAudios = audioPool.length > 0 ? audioPool : audioData.tracks;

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

          {/* Global Quick Search */}
          <div className="order-3 w-full sm:order-2 sm:max-w-md lg:max-w-lg">
            <label htmlFor="global-search" className="sr-only">
              Search characters and edit audios
            </label>
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-500" />
              <input
                ref={searchInputRef}
                id="global-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search characters, franchises, or tracks..."
                className="w-full rounded-lg border border-zinc-800 bg-[#111113] py-2 pl-9 pr-12 text-[13px] text-zinc-100 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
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
          </div>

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
            tracks={audioData.tracks}
            error={audioData.error}
            searchQuery={searchQuery}
            speedFilter={speedFilter}
            onSpeedFilterChange={setSpeedFilter}
            selectedAudioId={selectedAudio?.id ?? null}
            onSelectAudio={handleSelectAudio}
            onResetFilters={() => {
              setSpeedFilter("All");
              setSearchQuery("");
            }}
          />

          <CharacterSection
            characters={animeData.characters}
            error={animeData.error}
            searchQuery={searchQuery}
            selectedCharacterId={selectedCharacter?.id ?? null}
            onSelectCharacter={handleSelectCharacter}
            onResetSearch={() => setSearchQuery("")}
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
            AniList (1h) · YouTube Data API v3 (6h) · LocalStorage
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
