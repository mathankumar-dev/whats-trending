export type SpeedTag = "Normal" | "Slowed" | "Super Slowed" | "Ultra Slowed";

export type SpeedFilter = "All" | SpeedTag;

export interface AudioTrack {
  id: string;
  title: string;
  channel: string;
  thumbnail: string;
  url: string;
  speedTag: SpeedTag;
  genre: "Brazilian Funk" | "Montagem" | "Phonk" | "Edit Audio";
  publishedAt: string;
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
