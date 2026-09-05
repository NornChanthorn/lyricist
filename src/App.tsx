import React, { useState, useEffect } from "react";
import {
  Search,
  BookOpen,
  Music,
  Heart,
  HelpCircle,
  Loader2,
  Bookmark,
  Sparkles,
  Info,
  ChevronRight,
  Globe,
  Star,
} from "lucide-react";
import TrendingList from "./components/TrendingList";
import TrackCard from "./components/TrackCard";
import LyricsPanel from "./components/LyricsPanel";
import AudioPlayerBar from "./components/AudioPlayerBar";
import { Track, LyricDetails, SavedTrack } from "./types";

export default function App() {
  const [activeTab, setActiveTab] = useState<"search" | "notebook" | "about">("search");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Selected track for lyrics retrieval
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(null);
  const [lyricDetails, setLyricDetails] = useState<LyricDetails | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState<boolean>(false);
  const [lyricsError, setLyricsError] = useState<string | null>(null);

  // Global Audio Player state
  const [playingTrack, setPlayingTrack] = useState<Track | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [playbackTime, setPlaybackTime] = useState<number>(0);
  const [playbackDuration, setPlaybackDuration] = useState<number>(0);

  // Saved notebook / library
  const [savedTracks, setSavedTracks] = useState<SavedTrack[]>([]);

  // Load saved tracks on initial mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("lyricist_saved_tracks");
      if (stored) {
        setSavedTracks(JSON.parse(stored));
      }
    } catch (err) {
      console.error("Failed to load saved tracks:", err);
    }
  }, []);

  // Save tracks to local storage when state changes
  const updateSavedTracks = (updated: SavedTrack[]) => {
    setSavedTracks(updated);
    try {
      localStorage.setItem("lyricist_saved_tracks", JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to persist saved tracks:", err);
    }
  };

  const handleSaveToggle = (track: Track) => {
    const isAlreadySaved = savedTracks.some((t) => t.trackId === track.trackId);
    if (isAlreadySaved) {
      const updated = savedTracks.filter((t) => t.trackId !== track.trackId);
      updateSavedTracks(updated);
    } else {
      const newSaved: SavedTrack = {
        ...track,
        savedAt: Date.now(),
      };
      const updated = [newSaved, ...savedTracks];
      updateSavedTracks(updated);
    }
  };

  // Run search
  const handleSearch = async (term: string) => {
    if (!term.trim()) return;
    setSearchQuery(term);
    setSearchLoading(true);
    setSearchError(null);

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
      if (!res.ok) {
        throw new Error("Search service returned an error state.");
      }
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch (err: any) {
      console.error("Search error:", err);
      setSearchError(err.message || "Failed to search music.");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(searchQuery);
  };

  // Select suggestion
  const handleSelectSuggestion = (term: string) => {
    setSearchQuery(term);
    handleSearch(term);
  };

  // Fetch lyrics & meaning
  const handleSelectTrackForLyrics = async (track: Track) => {
    setSelectedTrack(track);
    setLyricDetails(null);
    setLyricsLoading(true);
    setLyricsError(null);

    try {
      const res = await fetch("/api/lyrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: track.trackName,
          artist: track.artistName,
          album: track.collectionName || "",
          duration: track.trackTimeMillis,
        }),
      });

      if (!res.ok) {
        throw new Error("Lyrics service was unable to fulfill this request.");
      }

      const data = await res.json();
      setLyricDetails({
        lyrics: data.lyrics,
        syncedLyrics: data.syncedLyrics ?? null,
        plainLyrics: data.plainLyrics ?? null,
        meaning: data.meaning,
        facts: data.facts,
        groundingSources: data.groundingSources,
      });
    } catch (err: any) {
      console.error("Lyrics fetching error:", err);
      setLyricsError(err.message || "Could not retrieve transcript from archives.");
    } finally {
      setLyricsLoading(false);
    }
  };

  // Play audio toggle
  const handlePlayToggle = (track: Track) => {
    if (playingTrack?.trackId === track.trackId) {
      setIsAudioPlaying(!isAudioPlaying);
    } else {
      setPlayingTrack(track);
      setIsAudioPlaying(true);
      setPlaybackTime(0);
      setPlaybackDuration(0);
    }
  };

  const handleGlobalPlayerToggle = (playing: boolean) => {
    setIsAudioPlaying(playing);
  };

  const isLyricsSyncedToPlayback =
    Boolean(playingTrack && selectedTrack && playingTrack.trackId === selectedTrack.trackId);

  return (
    <div
      id="lyricist-app-root"
      className="min-h-screen bg-[#0A0A0A] text-slate-100 flex flex-col font-sans selection:bg-white selection:text-black overflow-x-hidden"
    >
      {/* Editorial Navigation Header */}
      <nav className="flex items-center justify-between px-6 md:px-12 py-6 border-b border-white/10 backdrop-blur-md sticky top-0 z-40 bg-[#0A0A0A]/90">
        <div 
          onClick={() => {
            setSelectedTrack(null);
            setLyricDetails(null);
            setActiveTab("search");
          }}
          className="text-2xl font-bold tracking-tighter italic font-serif uppercase cursor-pointer hover:opacity-80 transition-opacity"
        >
          Lyricist.
        </div>
        <div className="flex space-x-6 md:space-x-8 text-[11px] font-mono uppercase tracking-[0.2em] text-slate-400">
          <button
            onClick={() => setActiveTab("search")}
            className={`transition-colors py-1 ${
              activeTab === "search" ? "text-white border-b border-white" : "hover:text-white"
            }`}
          >
            Search
          </button>
          <button
            onClick={() => setActiveTab("notebook")}
            className={`transition-colors py-1 flex items-center gap-1.5 ${
              activeTab === "notebook" ? "text-white border-b border-white" : "hover:text-white"
            }`}
          >
            Notebook
            {savedTracks.length > 0 && (
              <span className="bg-white text-black px-1.5 py-0.2 text-[9px] rounded font-bold font-mono">
                {savedTracks.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("about")}
            className={`transition-colors py-1 ${
              activeTab === "about" ? "text-white border-b border-white" : "hover:text-white"
            }`}
          >
            About
          </button>
        </div>
      </nav>

      {/* Main Container Layout */}
      <div className={`flex-1 flex flex-col lg:flex-row overflow-hidden ${playingTrack ? "pb-32" : "pb-12"}`}>
        
        {/* Left Side: Controls/Lists (Sidebar style) */}
        <aside className="w-full lg:w-[420px] border-b lg:border-b-0 lg:border-r border-white/10 p-6 md:p-8 flex flex-col justify-between shrink-0">
          <div>
            {activeTab === "search" && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold block mb-3">
                    Music Directory
                  </span>
                  <form onSubmit={handleSearchSubmit} className="relative">
                    <input
                      id="search-input"
                      type="text"
                      placeholder="Search artist, song, or album..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onBlur={() => {
                            const trimmed = searchQuery.trim();
                            if (trimmed && trimmed !== searchQuery) {
                            setSearchQuery(trimmed);
                            }
                          }}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 pl-11 text-sm text-white placeholder-slate-500 outline-none focus:border-white/30 hover:border-white/20 transition-all font-mono"
                    />
                    <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-500" />
                    <button
                      type="submit"
                      className="absolute right-3 top-2 px-3 py-1 bg-white text-black text-[10px] uppercase tracking-wider font-mono font-bold rounded hover:bg-slate-200 transition-colors"
                    >
                      Go
                    </button>
                  </form>
                </div>

                {/* Trending searches (only show when no query or results have been searched) */}
                {searchResults.length === 0 && !searchLoading && (
                  <TrendingList onSelectSuggestion={handleSelectSuggestion} />
                )}

                {/* Search Loading Screen */}
                {searchLoading && (
                  <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                    <Loader2 className="w-6 h-6 text-white animate-spin mb-3" />
                    <p className="font-mono text-xs uppercase tracking-widest">Searching iTunes API...</p>
                  </div>
                )}

                {/* Search Error Screen */}
                {searchError && (
                  <div className="p-4 bg-red-950/20 border border-red-900/30 rounded-lg text-xs text-red-400">
                    {searchError}
                  </div>
                )}

                {/* Search Results */}
                {searchResults.length > 0 && !searchLoading && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
                        Results ({searchResults.length})
                      </span>
                      <button
                        onClick={() => {
                          setSearchResults([]);
                          setSearchQuery("");
                        }}
                        className="text-[10px] font-mono uppercase tracking-widest text-slate-400 hover:text-white"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                      {searchResults.map((track) => (
                        <TrackCard
                          key={track.trackId}
                          track={track}
                          isPlaying={playingTrack?.trackId === track.trackId && isAudioPlaying}
                          isSelected={selectedTrack?.trackId === track.trackId}
                          onPlayToggle={() => handlePlayToggle(track)}
                          onSelectLyrics={() => handleSelectTrackForLyrics(track)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "notebook" && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold block mb-1">
                    Your Saved Archives
                  </span>
                  <h3 className="font-serif italic text-3xl text-white">
                    Song Notebook
                  </h3>
                  <p className="font-sans text-xs text-slate-400 mt-1 leading-relaxed">
                    A curated shelf of tracks you have saved. Lyrics and annotations are cached locally.
                  </p>
                </div>

                {savedTracks.length === 0 ? (
                  <div className="border border-dashed border-white/10 rounded-xl p-8 text-center text-slate-500 space-y-3">
                    <Bookmark className="w-8 h-8 mx-auto opacity-40 text-slate-400" />
                    <p className="font-serif italic text-base text-slate-400">Your Notebook is empty</p>
                    <p className="font-sans text-[11px] max-w-xs mx-auto">
                      Search for tracks in the directory, view their lyrics, and click the bookmark button to build your personal lyric archive.
                    </p>
                    <button
                      onClick={() => setActiveTab("search")}
                      className="mt-2 px-4 py-1.5 border border-white/20 hover:border-white rounded-full text-[10px] uppercase tracking-wider font-mono text-white transition-colors"
                    >
                      Search Tracks
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
                        Saved Items ({savedTracks.length})
                      </span>
                      <button
                        onClick={() => {
                          if (confirm("Are you sure you want to clear your saved tracks?")) {
                            updateSavedTracks([]);
                          }
                        }}
                        className="text-[10px] font-mono uppercase tracking-widest text-red-500 hover:text-red-400"
                      >
                        Clear All
                      </button>
                    </div>

                    <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                      {savedTracks.map((track) => (
                        <TrackCard
                          key={track.trackId}
                          track={track}
                          isPlaying={playingTrack?.trackId === track.trackId && isAudioPlaying}
                          isSelected={selectedTrack?.trackId === track.trackId}
                          onPlayToggle={() => handlePlayToggle(track)}
                          onSelectLyrics={() => handleSelectTrackForLyrics(track)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "about" && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold block mb-1">
                    Editorial Profile
                  </span>
                  <h3 className="font-serif italic text-3xl text-white">
                    About Lyricist
                  </h3>
                </div>

                <div className="font-serif italic text-slate-300 space-y-4 text-sm leading-relaxed border-l-2 border-white/20 pl-4 py-1">
                  <p>
                    "Music, once admitted to the soul, becomes a sort of spirit, and never dies." 
                  </p>
                  <p className="font-sans text-[10px] uppercase tracking-widest text-slate-500 font-bold not-italic">
                    — Percy Bysshe Shelley
                  </p>
                </div>

                <div className="font-sans text-xs text-slate-400 space-y-4 leading-relaxed">
                  <p>
                    Lyricist is an elegant editorial lyric companion that blends high-fidelity metadata with artificial intelligence. 
                  </p>
                  <p>
                    By connecting directly to the **iTunes Search API**, Lyricist retrieves accurate track credentials, release information, and 30-second high-fidelity audio previews.
                  </p>
                  <p>
                    Behind each song is a story. Through **Gemini 3.5 Flash**, Lyricist uses Google Search Grounding to summon the exact transcript of the lyrics, decrypt their emotional themes, and deliver interesting recording trivia.
                  </p>
                  <p>
                    You can save your curated selections into your **Song Notebook**, cached locally for reflection across listening sessions.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Mini active player card on sidebar bottom if playing and active */}
          {playingTrack && (
            <div className="mt-8 pt-6 border-t border-white/10 hidden lg:block">
              <span className="text-[9px] uppercase tracking-widest text-slate-500 font-mono block mb-3">
                Current Preview
              </span>
              <div className="flex items-center gap-3 bg-white/5 border border-white/5 p-3 rounded-xl">
                <div className="w-10 h-10 bg-slate-800 rounded overflow-hidden shadow">
                  <img
                    src={playingTrack.artworkUrl100}
                    alt={playingTrack.trackName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white line-clamp-1">{playingTrack.trackName}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wide line-clamp-1 mt-0.5">{playingTrack.artistName}</div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setIsAudioPlaying(!isAudioPlaying)}
                    className="w-7 h-7 bg-white text-black hover:bg-slate-200 rounded-full flex items-center justify-center transition-all"
                  >
                    {isAudioPlaying ? (
                      <span className="w-2 h-2.5 bg-black inline-block rounded-sm"></span>
                    ) : (
                      <span className="w-0 h-0 border-y-4 border-y-transparent border-l-6 border-l-black ml-0.5"></span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Right Side: Display (Song Lyrics Panel / Empty State Placeholder) */}
        <section className="flex-1 p-6 md:p-12 flex flex-col justify-center min-w-0">
          {selectedTrack ? (
            <div className="h-full flex flex-col justify-between">
              <LyricsPanel
                track={selectedTrack}
                details={
                  lyricDetails || {
                    lyrics: "",
                    syncedLyrics: null,
                    plainLyrics: null,
                    meaning: "",
                    facts: [],
                  }
                }
                loading={lyricsLoading}
                error={lyricsError}
                isSaved={savedTracks.some((t) => t.trackId === selectedTrack.trackId)}
                onSaveToggle={() => handleSaveToggle(selectedTrack)}
                playbackTime={isLyricsSyncedToPlayback ? playbackTime : 0}
                playbackDuration={isLyricsSyncedToPlayback ? playbackDuration : 0}
                isSyncedToPlayback={isLyricsSyncedToPlayback}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center max-w-xl mx-auto py-16 px-4">
              <div className="text-2xl font-serif italic text-white/20 mb-4 tracking-tighter">
                Lyricist.
              </div>
              <h1 className="text-4xl md:text-6xl font-serif italic leading-tight tracking-tight text-white mb-6">
                Discover the stories written in rhythm.
              </h1>
              <p className="font-sans text-sm text-slate-400 leading-relaxed max-w-md mb-8">
                Search the iTunes directory to retrieve accurate transcriptions, poetic translations, and Gemini-curated background contexts.
              </p>

              {/* Dynamic instruction badge based on secrets configuration */}
              <div className="p-5 bg-white/5 border border-white/5 rounded-2xl text-left w-full">
                <div className="flex gap-3 items-start">
                  <Sparkles className="w-5 h-5 text-white/80 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-sans font-semibold text-xs text-white uppercase tracking-wider">
                      AI Powered Capabilities
                    </h5>
                    <p className="font-sans text-[11px] text-slate-400 leading-relaxed mt-1">
                      Our intelligent lyrics model uses search grounding to verify translations and annotations against modern digital musicology resources. Configure your <strong>GEMINI_API_KEY</strong> in the secrets panel to activate full capabilities.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Global Bottom Audio Player Bar */}
      <AudioPlayerBar
        track={playingTrack}
        isPlaying={isAudioPlaying}
        onPlayToggle={handleGlobalPlayerToggle}
        onTimeChange={setPlaybackTime}
        onDurationChange={setPlaybackDuration}
      />

      {/* Footer */}
      <footer className="h-12 border-t border-white/10 flex items-center px-6 md:px-12 justify-between text-[10px] text-slate-500 uppercase tracking-[0.2em] bg-[#0A0A0A] shrink-0 mt-auto">
        <div>Source: iTunes Music API</div>
        <div className="hidden sm:block">AI Intelligence: Gemini 3.5 Flash</div>
        <div>© 2026 Lyricist Editorial</div>
      </footer>
    </div>
  );
}
