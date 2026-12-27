import type { AudioTrack, CharacterItem, EditStyle } from "./types";

export const EDIT_STYLES: EditStyle[] = [
  {
    id: "hard-beat-sync",
    name: "Hard Beat-Sync / CC Shake",
    vibe: "Razor-sharp cuts locked to every kick + directional blur & RGB split",
    aspectRatio: "9:16",
    length: "12–18s",
    pacingTip: "Hit a 1-frame white flash and Z-axis zoom punch on every snare.",
    bestFor: ["Normal", "Slowed"],
    extraTags: ["#beatsync", "#ccshake", "#velocityedit"],
  },
  {
    id: "twixtor-velocity",
    name: "Twixtor Velocity",
    vibe: "Silky 60fps speed-ramps plunging into slow-motion impact frames",
    aspectRatio: "9:16",
    length: "12–18s",
    pacingTip: "Graph ease out from 300% speed down to 25% right before the bass drop.",
    bestFor: ["Super Slowed", "Slowed"],
    extraTags: ["#twixtor", "#velocity", "#60fps"],
  },
  {
    id: "dark-manga-animation",
    name: "Dark Manga Animation",
    vibe: "High-contrast B&W panels, ink glow eyes, and camera dolly parallax",
    aspectRatio: "9:16",
    length: "14–18s",
    pacingTip: "Separate character layers in Photoshop and push 3D Z-depth on reverb tails.",
    bestFor: ["Ultra Slowed", "Super Slowed"],
    extraTags: ["#mangaanimation", "#darkedit", "#mmv"],
  },
  {
    id: "aura-sigma-intro",
    name: "Aura / Sigma Intro",
    vibe: "Slow walk-in cold open, deep vignettes, flickering CRT subtitles",
    aspectRatio: "9:16",
    length: "12–18s",
    pacingTip: "Hold a moody dialogue hook for 3s before unleashing the slowed drop.",
    bestFor: ["Ultra Slowed", "Super Slowed"],
    extraTags: ["#aura", "#sigmaedit", "#coldedit"],
  },
  {
    id: "typography-flash",
    name: "Typography / Lyric Flash",
    vibe: "Bold kinetic type behind subject cutout synced to vocal chops",
    aspectRatio: "9:16",
    length: "12–16s",
    pacingTip: "Use Roto Brush behind single-word kinetic titles for instant retention.",
    bestFor: ["Normal", "Slowed"],
    extraTags: ["#typography", "#rotoscope", "#viral"],
  },
  {
    id: "split-screen-parallel",
    name: "Split-Screen Parallel",
    vibe: "Prime vs. fallen era duality matched shot-for-shot across the beat",
    aspectRatio: "9:16",
    length: "15–18s",
    pacingTip: "Flip the frame horizontally on the bridge so eyes align dead center.",
    bestFor: ["Slowed", "Ultra Slowed"],
    extraTags: ["#parallels", "#transition", "#storytelling"],
  },
];

function slugTag(input: string): string {
  return input
    .toLowerCase()
    .replaceAll(/[^a-z0-9]/g, "")
    .slice(0, 24);
}

export function buildCaptionAndTags(
  character: CharacterItem,
  audio: AudioTrack,
  style: EditStyle,
): string {
  const cleanTitle = audio.title.replace(/\([^)]*\)/g, "").trim();
  const charTag = slugTag(character.name);
  const franchiseTag = slugTag(character.franchise.split("/")[0] ?? "");
  const speedTagSlug = slugTag(audio.speedTag);

  const hooks = [
    `${character.name} really didn't have to go this hard.`,
    `POV: ${character.name} enters the frame and it's over.`,
    `Peak aura unlocked — ${character.name} x ${cleanTitle}.`,
    `Wait for the drop... ${character.name} hit different on this one.`,
  ];
  const hookIndex =
    (character.name.length + audio.title.length + style.name.length) %
    hooks.length;

  const tags = Array.from(
    new Set(
      [
        "#edit",
        "#phonk",
        "#montagem",
        "#amv",
        "#aftereffects",
        "#capcut",
        charTag ? `#${charTag}` : "",
        franchiseTag ? `#${franchiseTag}` : "",
        speedTagSlug && speedTagSlug !== "normal"
          ? `#${speedTagSlug}`
          : "#brazilianfunk",
        ...style.extraTags.slice(0, 2),
      ].filter(Boolean),
    ),
  ).join(" ");

  return `${hooks[hookIndex]}\n\nAudio: ${audio.title}\nStyle: ${style.name} (${style.aspectRatio} • ${style.length})\n\n${tags}`;
}

export function pickRecommendedStyle(audio: AudioTrack): EditStyle {
  const matches = EDIT_STYLES.filter((style) =>
    style.bestFor.includes(audio.speedTag),
  );
  if (matches.length === 0) return EDIT_STYLES[0];
  const hash = audio.title
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return matches[hash % matches.length];
}
