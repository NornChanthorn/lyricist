import React, { useState, useEffect } from "react";
import {
  Sparkles,
  BookOpen,
  Info,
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

interface LyricsPanelProps {
  track: Track;
  details: LyricDetails;
  loading: boolean;
  error: string | null;
  isSaved: boolean;
  onSaveToggle: () => void;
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
}: LyricsPanelProps) {
  const [activeTab, setActiveTab] = useState<"lyrics" | "meaning" | "facts">("lyrics");
  const [fontSize, setFontSize] = useState<number>(20);
  const [copied, setCopied] = useState<boolean>(false);
  const [targetLang, setTargetLang] = useState<string>("");
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState<boolean>(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  // Reset states when the track changes
  useEffect(() => {
    setActiveTab("lyrics");
    setTargetLang("");
    setTranslations({});
    setTranslationError(null);
  }, [track.trackId]);

  // Handle copy to clipboard
  const handleCopy = () => {
    const textToCopy = targetLang && translations[targetLang] 
      ? translations[targetLang] 
      : details.lyrics;
    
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
          lyrics: details.lyrics,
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
      <div className="flex-1 p-8 overflow-y-auto max-h-[550px] min-h-[400px] bg-gradient-to-b from-[#0F0F0F] to-[#0A0A0A]">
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
                        {details.lyrics}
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
                ) : (
                  <pre
                    style={{ fontSize: `${fontSize}px` }}
                    className="font-serif whitespace-pre-wrap leading-relaxed text-slate-300/90 max-w-2xl mx-auto font-light"
                  >
                    {details.lyrics}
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
