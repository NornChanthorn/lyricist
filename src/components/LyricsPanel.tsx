import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Sparkles,
  Type,
  Copy,
  Check,
  Globe,
  Loader2,
  Bookmark,
  BookmarkCheck,
  HelpCircle,
} from "lucide-react";
import { Track, LyricDetails } from "../types";
import {
  estimatePreviewOffset,
  findActiveLyricIndex,
  looksLikeLrc,
  parseLrc,
  previewOverlapsLyrics,
  SyncedLyricLine,
} from "../lib/lrc";

const PREVIEW_OFFSET_STORAGE_KEY = "lyricist_preview_offsets";

function loadPreviewOffset(trackId: number): number | null {
  try {
    const raw = localStorage.getItem(PREVIEW_OFFSET_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, number>;
    const value = map[String(trackId)];
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function savePreviewOffset(trackId: number, offset: number) {
  try {
    const raw = localStorage.getItem(PREVIEW_OFFSET_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    map[String(trackId)] = offset;
    localStorage.setItem(PREVIEW_OFFSET_STORAGE_KEY, JSON.stringify(map));
  } catch (err) {
    console.error("Failed to persist preview offset:", err);
  }
}

function clearPreviewOffset(trackId: number) {
  try {
    const raw = localStorage.getItem(PREVIEW_OFFSET_STORAGE_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, number>;
    delete map[String(trackId)];
    localStorage.setItem(PREVIEW_OFFSET_STORAGE_KEY, JSON.stringify(map));
  } catch (err) {
    console.error("Failed to clear preview offset:", err);
  }
}

function formatClock(time: number): string {
  const mins = Math.floor(Math.max(0, time) / 60);
  const secs = Math.floor(Math.max(0, time) % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

interface LyricsPanelProps {
  track: Track;
  details: LyricDetails;
  loading: boolean;
  error: string | null;
  isSaved: boolean;
  onSaveToggle: () => void;
  playbackTime?: number;
  playbackDuration?: number;
  isSyncedToPlayback?: boolean;
}

const TRANSLATION_LANGUAGES = [
  { code: "", label: "Original" },
  { code: "Spanish", label: "Spanish (Español)" },
  { code: "Japanese", label: "Japanese (日本語)" },
  { code: "French", label: "French (Français)" },
  { code: "German", label: "German (Deutsch)" },
  { code: "Portuguese", label: "Portuguese (Português)" },
  { code: "Chinese", label: "Chinese (中文)" },
  { code: "Korean", label: "Korean (한국어)" },
];

export default function LyricsPanel({
  track,
  details,
  loading,
  error,
  isSaved,
  onSaveToggle,
  playbackTime = 0,
  playbackDuration = 0,
  isSyncedToPlayback = false,
}: LyricsPanelProps) {
  const [activeTab, setActiveTab] = useState<"lyrics" | "meaning" | "facts">("lyrics");
  const [fontSize, setFontSize] = useState<number>(20);
  const [copied, setCopied] = useState<boolean>(false);
  const [targetLang, setTargetLang] = useState<string>("");
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState<boolean>(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [previewOffset, setPreviewOffset] = useState<number>(0);
  const [offsetSource, setOffsetSource] = useState<"none" | "estimated" | "saved" | "manual">("none");
  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const userPausedScrollRef = useRef(false);
  const programmaticScrollRef = useRef(false);
  const resumeScrollTimerRef = useRef<number | null>(null);

  const syncedLines = useMemo(() => {
    if (details.syncedLyrics) return parseLrc(details.syncedLyrics);
    if (looksLikeLrc(details.lyrics)) return parseLrc(details.lyrics);
    return [];
  }, [details.syncedLyrics, details.lyrics]);

  const plainLyricsText = details.plainLyrics
    || (syncedLines.length > 0 ? syncedLines.map((line) => line.text).join("\n") : details.lyrics);

  const songTime = previewOffset + (isSyncedToPlayback ? playbackTime : 0);

  const activeLineIndex = isSyncedToPlayback
    ? findActiveLyricIndex(syncedLines, songTime)
    : -1;

  const previewStartIndex =
    previewOffset > 0 ? findActiveLyricIndex(syncedLines, previewOffset) : -1;

  const showPreviewOverlapNote =
    isSyncedToPlayback &&
    syncedLines.length > 0 &&
    playbackDuration > 0 &&
    !previewOverlapsLyrics(syncedLines, playbackDuration, previewOffset);

  // Reset states when the track changes
  useEffect(() => {
    setActiveTab("lyrics");
    setTargetLang("");
    setTranslations({});
    setTranslationError(null);
    userPausedScrollRef.current = false;
  }, [track.trackId]);

  useEffect(() => {
    if (syncedLines.length === 0) {
      setPreviewOffset(0);
      setOffsetSource("none");
      return;
    }

    const saved = loadPreviewOffset(track.trackId);
    if (saved != null) {
      setPreviewOffset(saved);
      setOffsetSource("saved");
      return;
    }

    const estimated = estimatePreviewOffset(
      syncedLines,
      track.trackTimeMillis ? track.trackTimeMillis / 1000 : undefined
    );
    setPreviewOffset(estimated);
    setOffsetSource(estimated > 0 ? "estimated" : "none");
  }, [track.trackId, track.trackTimeMillis, syncedLines]);

  const persistOffset = (nextOffset: number, source: "saved" | "manual") => {
    const clamped = Math.max(0, nextOffset);
    setPreviewOffset(clamped);
    setOffsetSource(source);
    savePreviewOffset(track.trackId, clamped);
    userPausedScrollRef.current = false;
  };

  const handleAlignToLine = (line: SyncedLyricLine) => {
    persistOffset(line.time - playbackTime, "manual");
  };

  const handleNudgeOffset = (delta: number) => {
    persistOffset(previewOffset + delta, "manual");
  };

  const handleResetOffset = () => {
    clearPreviewOffset(track.trackId);
    const estimated = estimatePreviewOffset(
      syncedLines,
      track.trackTimeMillis ? track.trackTimeMillis / 1000 : undefined
    );
    setPreviewOffset(estimated);
    setOffsetSource(estimated > 0 ? "estimated" : "none");
    userPausedScrollRef.current = false;
  };

  const followLineIndex = isSyncedToPlayback ? activeLineIndex : previewStartIndex;

  useEffect(() => {
    if (activeTab !== "lyrics" || followLineIndex < 0) return;
    if (userPausedScrollRef.current || !activeLineRef.current) return;

    programmaticScrollRef.current = true;
    activeLineRef.current.scrollIntoView({ block: "center", behavior: "smooth" });
    const unlock = window.setTimeout(() => {
      programmaticScrollRef.current = false;
    }, 450);

    return () => window.clearTimeout(unlock);
  }, [followLineIndex, activeTab, track.trackId]);

  const handleLyricsScroll = () => {
    if (programmaticScrollRef.current) return;
    userPausedScrollRef.current = true;
    if (resumeScrollTimerRef.current) {
      window.clearTimeout(resumeScrollTimerRef.current);
    }
    resumeScrollTimerRef.current = window.setTimeout(() => {
      userPausedScrollRef.current = false;
    }, 4000);
  };

  // Handle copy to clipboard
  const handleCopy = () => {
    const textToCopy = targetLang && translations[targetLang] 
      ? translations[targetLang] 
      : plainLyricsText;
    
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Handle translation requests using the Gemini-powered translate endpoint
  const handleTranslate = async (lang: string) => {
    setTargetLang(lang);
    if (!lang) {
      setTranslationError(null);
      return; // "Original" selected
    }

    if (translations[lang]) {
      return; // Already translated and cached
    }

    setTranslating(true);
    setTranslationError(null);

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lyrics: plainLyricsText,
          language: lang,
        }),
      });

      if (!response.ok) {
        throw new Error("Translation request failed");
      }

      const data = await response.json();
      setTranslations((prev) => ({
        ...prev,
        [lang]: data.translation,
      }));
    } catch (err: any) {
      console.error("Translation error:", err);
      setTranslationError("Failed to translate lyrics. Please try again.");
    } finally {
      setTranslating(false);
    }
  };

  if (loading) {
    return (
      <div id="lyrics-panel-loading" className="flex flex-col items-center justify-center p-12 bg-black rounded-xl border border-white/10 shadow-md min-h-[450px]">
        <Loader2 className="w-8 h-8 text-white animate-spin mb-4" />
        <h4 className="font-serif italic text-2xl text-white mb-2">
          Retrieving Lyrics
        </h4>
        <p className="font-sans text-xs text-slate-400 text-center max-w-xs leading-relaxed">
          Using Gemini Search Grounding to assemble the accurate transcript, trivia, and semantic profile.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div id="lyrics-panel-error" className="flex flex-col items-center justify-center p-12 bg-black rounded-xl border border-white/10 shadow-md min-h-[450px]">
        <div className="p-3 bg-white/5 border border-white/10 text-slate-400 rounded-full mb-4">
          <HelpCircle className="w-6 h-6" />
        </div>
        <h4 className="font-serif italic text-2xl text-white mb-2">
          Transcript Unavailable
        </h4>
        <p className="font-sans text-xs text-slate-400 text-center max-w-md">
          {error}
        </p>
      </div>
    );
  }

  return (
    <div
      id="lyrics-panel-container"
      className="bg-black rounded-xl border border-white/10 shadow-2xl overflow-hidden flex flex-col h-full"
    >
      {/* Header Info */}
      <div className="p-8 border-b border-white/10 bg-[#0F0F0F]">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <span className="text-[9px] font-mono uppercase tracking-[0.25em] text-slate-500 font-semibold mb-3 block">
              Now Viewing
            </span>
            <h3 className="font-serif italic text-4xl md:text-5xl text-white leading-tight tracking-tight truncate">
              {track.trackName}
            </h3>
            <p className="font-sans text-sm text-slate-400 mt-1 uppercase tracking-[0.1em]">
              {track.artistName}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              id="lyrics-save-toggle"
              onClick={onSaveToggle}
              className={`p-2.5 rounded-full border transition-all duration-300 ${
                isSaved
                  ? "bg-white text-black border-white"
                  : "bg-transparent border-white/20 text-slate-400 hover:text-white hover:border-white/55"
              }`}
              title={isSaved ? "Saved to Notebook" : "Save to Notebook"}
            >
              {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
            <button
              id="lyrics-copy-btn"
              onClick={handleCopy}
              className="p-2.5 bg-transparent border border-white/20 rounded-full text-slate-400 hover:text-white hover:border-white/55 transition-all"
              title="Copy to Clipboard"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Action Tabs & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-8">
          {/* Tab Selection */}
          <div className="flex space-x-6 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 border-b border-white/5 pb-2">
            <button
              id="tab-lyrics"
              onClick={() => setActiveTab("lyrics")}
              className={`pb-1 transition-all ${
                activeTab === "lyrics"
                  ? "text-white border-b-2 border-white"
                  : "hover:text-slate-300"
              }`}
            >
              Lyrics
              {syncedLines.length > 0 && (
                <span className="ml-2 normal-case tracking-normal font-mono text-[8px] text-slate-500">
                  {isSyncedToPlayback ? "Preview sync" : "Timed"}
                </span>
              )}
            </button>
            <button
              id="tab-meaning"
              onClick={() => setActiveTab("meaning")}
              className={`pb-1 transition-all ${
                activeTab === "meaning"
                  ? "text-white border-b-2 border-white"
                  : "hover:text-slate-300"
              }`}
            >
              Behind the Lyrics
            </button>
            {details.facts && details.facts.length > 0 && (
              <button
                id="tab-facts"
                onClick={() => setActiveTab("facts")}
                className={`pb-1 transition-all ${
                  activeTab === "facts"
                    ? "text-white border-b-2 border-white"
                    : "hover:text-slate-300"
                }`}
              >
                Facts
              </button>
            )}
          </div>

          {/* Controls for Lyrics Tab */}
          {activeTab === "lyrics" && (
            <div className="flex items-center gap-4 self-end sm:self-auto">
              {/* Language Selector */}
              <div className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-slate-500" />
                <select
                  id="translation-language-select"
                  value={targetLang}
                  onChange={(e) => handleTranslate(e.target.value)}
                  className="bg-white/5 border border-white/15 text-slate-300 rounded-full text-[10px] uppercase tracking-wider py-1 px-3 outline-none hover:border-white/30 transition-colors"
                >
                  {TRANSLATION_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-[#0A0A0A] text-white">
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Font Size Adjust */}
              <div className="flex items-center gap-1 border border-white/10 rounded-full p-0.5 bg-white/5">
                <button
                  id="font-decrease"
                  onClick={() => setFontSize((size) => Math.max(14, size - 2))}
                  className="p-1 text-slate-400 hover:text-white font-bold rounded-full text-xs px-2"
                  title="Smaller text"
                >
                  A-
                </button>
                <span className="text-[10px] font-mono px-1 text-slate-600">
                  <Type className="w-3 h-3 inline" />
                </span>
                <button
                  id="font-increase"
                  onClick={() => setFontSize((size) => Math.min(32, size + 2))}
                  className="p-1 text-slate-400 hover:text-white font-bold rounded-full text-xs px-2"
                  title="Larger text"
                >
                  A+
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Pane */}
      <div
        className="flex-1 p-8 overflow-y-auto max-h-[550px] min-h-[400px] bg-gradient-to-b from-[#0F0F0F] to-[#0A0A0A]"
        onScroll={handleLyricsScroll}
      >
        {activeTab === "lyrics" && (
          <div className="relative">
            {translating ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                <Loader2 className="w-6 h-6 text-white animate-spin mb-3" />
                <p className="font-sans text-xs uppercase tracking-wider">Translating with Gemini...</p>
              </div>
            ) : translationError ? (
              <div className="p-4 bg-red-950/20 border border-red-900/40 text-red-400 rounded-xl text-xs text-center mb-4">
                {translationError}
                <button
                  onClick={() => handleTranslate(targetLang)}
                  className="block mx-auto mt-2 text-white font-semibold underline"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {syncedLines.length > 0 && !targetLang && (
                  <div className="flex flex-col items-center gap-2 text-center">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 max-w-md">
                      {offsetSource === "manual" || offsetSource === "saved"
                        ? `Aligned to preview at ${formatClock(previewOffset)}`
                        : "Previews start mid-song. Tap the line you hear to align."}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleNudgeOffset(-1)}
                        className="px-2 py-0.5 border border-white/15 rounded-full text-[10px] font-mono text-slate-400 hover:text-white hover:border-white/40"
                        title="Shift lyrics earlier"
                      >
                        −1s
                      </button>
                      <span className="font-mono text-[10px] text-slate-500 min-w-[3rem]">
                        {formatClock(previewOffset)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleNudgeOffset(1)}
                        className="px-2 py-0.5 border border-white/15 rounded-full text-[10px] font-mono text-slate-400 hover:text-white hover:border-white/40"
                        title="Shift lyrics later"
                      >
                        +1s
                      </button>
                      {(offsetSource === "manual" || offsetSource === "saved") && (
                        <button
                          type="button"
                          onClick={handleResetOffset}
                          className="px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-slate-500 hover:text-white"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    {showPreviewOverlapNote && (
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-600">
                        This alignment still misses the preview window.
                      </p>
                    )}
                  </div>
                )}
                {/* Display side-by-side if language is selected and loaded */}
                {targetLang && translations[targetLang] ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div>
                      <h5 className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500 border-b border-white/5 pb-1 mb-4">
                        Original
                      </h5>
                      <pre
                        style={{ fontSize: `${fontSize}px` }}
                        className="font-serif whitespace-pre-wrap leading-relaxed text-slate-300 font-light"
                      >
                        {plainLyricsText}
                      </pre>
                    </div>
                    <div className="border-l border-white/5 pl-8">
                      <h5 className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/80 border-b border-white/5 pb-1 mb-4">
                        {TRANSLATION_LANGUAGES.find((l) => l.code === targetLang)?.label}
                      </h5>
                      <pre
                        style={{ fontSize: `${fontSize}px` }}
                        className="font-serif italic whitespace-pre-wrap leading-relaxed text-slate-100 font-light"
                      >
                        {translations[targetLang]}
                      </pre>
                    </div>
                  </div>
                ) : syncedLines.length > 0 ? (
                  <SyncedLyricLines
                    lines={syncedLines}
                    activeIndex={activeLineIndex}
                    previewStartIndex={previewStartIndex}
                    fontSize={fontSize}
                    isSynced={isSyncedToPlayback}
                    activeLineRef={activeLineRef}
                    onLineClick={handleAlignToLine}
                  />
                ) : (
                  <pre
                    style={{ fontSize: `${fontSize}px` }}
                    className="font-serif whitespace-pre-wrap leading-relaxed text-slate-300/90 max-w-2xl mx-auto font-light"
                  >
                    {plainLyricsText}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "meaning" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white/5 border border-white/5 p-8 rounded-xl">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-white" />
                <h4 className="font-serif italic text-xl text-white">
                  Lyrical Theme & Context
                </h4>
              </div>
              <p className="font-serif text-lg leading-relaxed text-slate-300 italic">
                {details.meaning || "Configure your API key to summon track insights."}
              </p>
            </div>
            
            <div className="p-4 bg-white/5 border border-white/5 rounded-lg flex items-center gap-3 text-[10px] text-slate-500 font-mono uppercase tracking-wider">
              <span className="text-white font-bold">GEMINI COGNITIVE LAYER</span>
              <span>•</span>
              <span>Search Grounding contextual synthesis</span>
            </div>
          </div>
        )}

        {activeTab === "facts" && (
          <div className="max-w-2xl mx-auto space-y-6">
            <h4 className="font-serif italic text-2xl text-white mb-6">
              Track Lore & Trivia
            </h4>
            <div className="space-y-4">
              {details.facts?.map((fact, idx) => (
                <div
                  key={idx}
                  className="flex gap-4 p-5 bg-white/5 rounded-xl border border-white/5 shadow-sm"
                >
                  <span className="font-mono text-xs text-slate-500 tracking-wider">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <p className="font-serif text-base text-slate-300 leading-relaxed italic">
                    {fact}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Grounding Sources / Footer */}
      {details.groundingSources && details.groundingSources.length > 0 && (
        <div className="p-4 bg-[#0A0A0A] border-t border-white/5 flex flex-wrap items-center gap-3 text-[10px] text-slate-500">
          <span className="font-mono text-[8px] uppercase tracking-widest border border-white/20 px-1.5 py-0.5 rounded text-white font-semibold">
            Sources
          </span>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {details.groundingSources.map((source, sIdx) => (
              <a
                key={sIdx}
                href={source.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-white hover:underline transition-colors"
              >
                {source.title.substring(0, 30)}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SyncedLyricLines({
  lines,
  activeIndex,
  previewStartIndex,
  fontSize,
  isSynced,
  activeLineRef,
  onLineClick,
}: {
  lines: SyncedLyricLine[];
  activeIndex: number;
  previewStartIndex: number;
  fontSize: number;
  isSynced: boolean;
  activeLineRef: React.RefObject<HTMLButtonElement | null>;
  onLineClick: (line: SyncedLyricLine) => void;
}) {
  return (
    <div className="max-w-2xl mx-auto space-y-1 py-4">
      {lines.map((line, index) => {
        const isActive = isSynced && index === activeIndex;
        const isPast = isSynced && activeIndex >= 0 && index < activeIndex;
        const isPreviewStart = !isActive && index === previewStartIndex;
        const shouldAttachRef = isActive || (!isSynced && isPreviewStart);

        let colorClass = "text-slate-300/90";
        if (isActive) {
          colorClass = "text-white scale-[1.03]";
        } else if (isPast) {
          colorClass = "text-slate-500";
        } else if (isSynced) {
          colorClass = "text-slate-600";
        } else if (isPreviewStart) {
          colorClass = "text-white/80";
        }

        return (
          <button
            key={`${line.time}-${index}`}
            id={`lyric-line-${index}`}
            type="button"
            ref={shouldAttachRef ? activeLineRef : undefined}
            onClick={() => onLineClick(line)}
            style={{ fontSize: `${fontSize}px` }}
            className={`block w-full bg-transparent border-0 appearance-none font-serif leading-relaxed font-light text-center transition-all duration-300 cursor-pointer hover:text-white ${colorClass} ${
              line.text ? "py-1.5" : "h-4"
            }`}
            title="Tap if this is the line you hear"
          >
            {line.text || "\u00A0"}
          </button>
        );
      })}
    </div>
  );
}
