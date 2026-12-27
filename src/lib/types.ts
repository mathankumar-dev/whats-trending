export type SpeedTag = "Normal" | "Slowed" | "Super Slowed" | "Ultra Slowed";

export type SpeedFilter = "All" | SpeedTag;

export type AudioMode = "edit-audios" | "charts" | "top-songs";

export type TrendingWindowDays = 7 | 14 | 30;

export type AudioSortMode = "trending" | "views";

export type AudioTypePreset =
  | "all"
  | "phonk"
  | "brazilian-funk"
  | "montagem"
  | "edit-audio"
  | "hardtekk";

export type ChartRegion = "US" | "BR" | "IN" | "GB" | "JP";

export type AudioGenre =
  | "Brazilian Funk"
  | "Montagem"
  | "Phonk"
  | "Hardtekk"
  | "Edit Audio"
  | "Trending Music";

export interface AudioTrack {
  id: string;
  title: string;
  channel: string;
  thumbnail: string;
  url: string;
  speedTag: SpeedTag;
  genre: AudioGenre;
  publishedAt: string;
  viewCount?: number;
  viewsPerDay?: number;
  durationSeconds?: number;
}

export interface CharacterItem {
  id: string;
  name: string;
  franchise: string;
  image: string;
  favourites: number;
  siteUrl?: string;
}

export interface AudioResponse {
  tracks: AudioTrack[];
  mode: AudioMode;
  region?: ChartRegion;
  typePreset?: AudioTypePreset;
  windowDays?: TrendingWindowDays;
  sort?: AudioSortMode;
  query?: string;
  updatedAt: string;
  error?: string;
}

export interface CharacterResponse {
  characters: CharacterItem[];
  updatedAt: string;
  error?: string;
}

export interface EditStyle {
  id: string;
  name: string;
  vibe: string;
  aspectRatio: string;
  length: string;
  pacingTip: string;
  bestFor: SpeedTag[];
  extraTags: string[];
}

export interface SavedIdea {
  id: string;
  character: CharacterItem;
  audio: AudioTrack;
  styleName: string;
  aspectRatio: string;
  length: string;
  caption: string;
  savedAt: string;
}
