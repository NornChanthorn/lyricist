export interface Track {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  artworkUrl100: string;
  previewUrl?: string;
  primaryGenreName?: string;
  trackTimeMillis?: number;
}

export interface LyricDetails {
  lyrics: string;
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
  meaning?: string;
  facts?: string[];
  groundingSources?: Array<{ title: string; uri: string }>;
}

export interface SavedTrack extends Track {
  savedAt: number;
}
