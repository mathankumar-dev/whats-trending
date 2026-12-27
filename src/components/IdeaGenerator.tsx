"use client";

import { useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import { buildCaptionAndTags, EDIT_STYLES } from "@/lib/ideaTemplates";
import { SPEED_TAG_STYLES } from "@/lib/speedTag";
import type { AudioTrack, CharacterItem, EditStyle, SavedIdea } from "@/lib/types";
import { MediaImage } from "./MediaImage";

interface IdeaGeneratorProps {
  selectedCharacter: CharacterItem | null;
  selectedAudio: AudioTrack | null;
  selectedStyle: EditStyle;
  onCycleStyle: () => void;
  onGenerateRandom: () => void;
  savedIdeas: SavedIdea[];
  isCurrentSaved: boolean;
  onSaveCurrent: (caption: string) => void;
  onLoadIdea: (idea: SavedIdea) => void;
  onDeleteIdea: (id: string) => void;
  onClearSaved: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  onNotify: (message: string) => void;
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function IdeaGenerator({
  selectedCharacter,
  selectedAudio,
  selectedStyle,
  onCycleStyle,
  onGenerateRandom,
  savedIdeas,
  isCurrentSaved,
  onSaveCurrent,
  onLoadIdea,
  onDeleteIdea,
  onClearSaved,
  mobileOpen,
  onMobileClose,
  onNotify,
}: IdeaGeneratorProps) {
  const [panelTab, setPanelTab] = useState<"builder" | "saved">("builder");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);

  const captionText =
    selectedCharacter && selectedAudio
      ? buildCaptionAndTags(selectedCharacter, selectedAudio, selectedStyle)
      : "";

  const handleCopy = async (text: string, id: string) => {
    const ok = await writeClipboard(text);
    if (ok) {
      setCopiedId(id);
      onNotify("Caption & hashtags copied");
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } else {
      onNotify("Clipboard access blocked — copy manually");
    }
  };

  const handleRandomClick = () => {
    setIsShuffling(true);
    setPanelTab("builder");
    onGenerateRandom();
    window.setTimeout(() => setIsShuffling(false), 300);
  };

  const panelContent = (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111113]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 px-4 py-3.5">
        <div>
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-zinc-100">
            Edit Idea Generator
          </h2>
          <p className="text-[11px] text-zinc-500">
            Pair, style &amp; caption builder
          </p>
        </div>

        <button
          type="button"
          onClick={onMobileClose}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100 xl:hidden"
          aria-label="Close Idea Generator drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 border-b border-zinc-800/80 text-xs">
        <button
          type="button"
          onClick={() => setPanelTab("builder")}
          className={`cursor-pointer border-b-2 py-2.5 font-medium transition-colors ${
            panelTab === "builder"
              ? "border-zinc-100 text-zinc-100"
              : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          Blueprint
        </button>
        <button
          type="button"
          onClick={() => setPanelTab("saved")}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 border-b-2 py-2.5 font-medium transition-colors ${
            panelTab === "saved"
              ? "border-zinc-100 text-zinc-100"
              : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          <span>Saved</span>
          <span className="font-mono text-[10px] tabular-nums text-zinc-400">
            ({savedIdeas.length})
          </span>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {panelTab === "builder" ? (
          <div className="space-y-4">
            {/* Primary Random Combo CTA */}
            <button
              type="button"
              onClick={handleRandomClick}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-zinc-100 px-4 py-2.5 text-xs font-semibold text-zinc-950 transition-colors duration-150 hover:bg-white active:bg-zinc-200"
            >
              <Shuffle
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  isShuffling ? "rotate-180" : ""
                }`}
              />
              <span>Generate Random Combo</span>
            </button>

            {selectedCharacter && selectedAudio ? (
              <>
                {/* Selected Pair */}
                <div className="space-y-2">
                  <span className="block font-mono text-[10px] font-medium uppercase tracking-widest text-zinc-500">
                    Selected Pair
                  </span>

                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
                      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-zinc-800/80">
                        <MediaImage
                          src={selectedCharacter.image}
                          alt={selectedCharacter.name}
                          sizes="160px"
                          fallbackLabel={selectedCharacter.name}
                          variant="character"
                          className="object-top"
                        />
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[11px] font-medium text-zinc-100">
                          {selectedCharacter.name}
                        </p>
                        <p className="truncate text-[10px] text-zinc-500">
                          {selectedCharacter.franchise}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono text-xs text-zinc-600">×</span>

                    <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
                      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-zinc-800/80">
                        <MediaImage
                          src={selectedAudio.thumbnail}
                          alt={selectedAudio.title}
                          sizes="160px"
                          fallbackLabel={selectedAudio.title}
                          variant="audio"
                        />
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[11px] font-medium text-zinc-100">
                          {selectedAudio.title}
                        </p>
                        <a
                          href={selectedAudio.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-zinc-400 transition-colors hover:text-zinc-100"
                        >
                          <span>YouTube</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Blueprint Table */}
                <div className="divide-y divide-zinc-800/80 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
                  <div className="flex items-start justify-between gap-2 p-3">
                    <div className="space-y-0.5">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                        Edit Style
                      </span>
                      <p className="text-[13px] font-medium text-zinc-100">
                        {selectedStyle.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onCycleStyle}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[10px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
                      title={`Cycle through ${EDIT_STYLES.length} edit styles`}
                    >
                      <RefreshCw className="h-2.5 w-2.5" />
                      Cycle
                    </button>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-zinc-800/80 text-[11px]">
                    <div className="px-3 py-2.5">
                      <span className="block font-mono text-[9px] uppercase tracking-widest text-zinc-500">
                        Format
                      </span>
                      <span className="mt-0.5 block font-mono tabular-nums text-zinc-200">
                        {selectedStyle.aspectRatio} · {selectedStyle.length}
                      </span>
                    </div>
                    <div className="px-3 py-2.5">
                      <span className="block font-mono text-[9px] uppercase tracking-widest text-zinc-500">
                        Speed
                      </span>
                      <span className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-zinc-200">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            SPEED_TAG_STYLES[selectedAudio.speedTag].dot
                          }`}
                        />
                        {selectedAudio.speedTag}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 p-3 text-[11px] leading-relaxed">
                    <p className="text-zinc-400">{selectedStyle.vibe}</p>
                    <p className="text-zinc-500">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                        Tip:{" "}
                      </span>
                      {selectedStyle.pacingTip}
                    </p>
                  </div>
                </div>

                {/* Caption Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-zinc-500">
                      Caption &amp; Hashtags
                    </span>
                    <span className="font-mono text-[10px] text-zinc-600">
                      Reels / Shorts / TikTok
                    </span>
                  </div>
                  <pre className="whitespace-pre-wrap break-words rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-[11px] leading-relaxed text-zinc-300">
                    {captionText}
                  </pre>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(captionText, "current")}
                    className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors duration-150 ${
                      copiedId === "current"
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : "border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-zinc-500 hover:bg-zinc-800"
                    }`}
                  >
                    {copiedId === "current" ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied Caption &amp; Hashtags</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Caption &amp; Hashtags</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSaveCurrent(captionText)}
                    className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors duration-150 ${
                      isCurrentSaved
                        ? "border-zinc-600 bg-zinc-800/80 text-zinc-100"
                        : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100"
                    }`}
                  >
                    {isCurrentSaved ? (
                      <>
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>Save Idea</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950 px-4 py-8 text-center text-xs text-zinc-500">
                Select any character and audio track to generate an edit blueprint.
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {savedIdeas.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-800 bg-zinc-950 px-4 py-12 text-center">
                <Bookmark className="h-5 w-5 text-zinc-600" />
                <p className="text-xs font-medium text-zinc-300">
                  No saved ideas yet
                </p>
                <p className="text-[11px] text-zinc-500">
                  Save combos from Blueprint to keep them in local storage.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Local Storage
                  </span>
                  <button
                    type="button"
                    onClick={onClearSaved}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-zinc-400 transition-colors hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear all
                  </button>
                </div>

                <ul className="space-y-2">
                  {savedIdeas.map((idea) => (
                    <li
                      key={idea.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 transition-colors hover:border-zinc-700"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="relative h-11 w-9 shrink-0 overflow-hidden rounded border border-zinc-800">
                          <MediaImage
                            src={idea.character.image}
                            alt={idea.character.name}
                            sizes="48px"
                            fallbackLabel={idea.character.name}
                            variant="character"
                            className="object-top"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="truncate text-xs font-medium text-zinc-100">
                            {idea.character.name}{" "}
                            <span className="text-zinc-600">×</span>{" "}
                            {idea.audio.title}
                          </p>
                          <p className="truncate text-[11px] text-zinc-500">
                            {idea.styleName}
                          </p>
                          <p className="font-mono text-[10px] tabular-nums text-zinc-600">
                            {idea.aspectRatio} · {idea.length}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadIdea(idea);
                            setPanelTab("builder");
                          }}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:bg-zinc-800"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(idea.caption, idea.id)}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
                          title="Copy caption & hashtags"
                        >
                          {copiedId === idea.id ? (
                            <Check className="h-3 w-3 text-zinc-100" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedId === idea.id ? "Copied" : "Copy"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteIdea(idea.id)}
                          className="inline-flex cursor-pointer items-center justify-center rounded-md border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-500 transition-colors hover:border-zinc-700 hover:text-rose-400"
                          aria-label={`Remove ${idea.character.name} combo`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden xl:sticky xl:top-[76px] xl:block xl:max-h-[calc(100vh-96px)]">
        <div className="flex max-h-[calc(100vh-96px)] flex-col">
          {panelContent}
        </div>
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Idea Generator"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onMobileClose}
            aria-label="Close drawer backdrop"
          />
          <div className="relative z-10 h-full w-full max-w-md p-3 sm:p-4">
            {panelContent}
          </div>
        </div>
      )}
    </>
  );
}
