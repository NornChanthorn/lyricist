import React from "react";
import { Sparkles } from "lucide-react";

interface TrendingListProps {
  onSelectSuggestion: (term: string) => void;
}

interface Suggestion {
  track: string;
  artist: string;
}

const POPULAR_SUGGESTIONS: Suggestion[] = [
  { track: "Blinding Lights", artist: "The Weeknd" },
  { track: "Flowers", artist: "Miley Cyrus" },
  { track: "Bohemian Rhapsody", artist: "Queen" },
  { track: "Yellow", artist: "Coldplay" },
  { track: "Cardigan", artist: "Taylor Swift" },
  { track: "Starboy", artist: "The Weeknd" },
  { track: "Creep", artist: "Radiohead" },
  { track: "Perfect", artist: "Ed Sheeran" },
];

export default function TrendingList({ onSelectSuggestion }: TrendingListProps) {
  return (
    <div id="trending-list-container" className="mb-10">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="w-4 h-4 text-slate-400" />
        <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold block">
          Trending Searches
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {POPULAR_SUGGESTIONS.map((s, index) => {
          const paddedIndex = String(index + 1).padStart(2, "0");
          return (
            <button
              key={index}
              id={`suggestion-btn-${index}`}
              onClick={() => onSelectSuggestion(`${s.track} ${s.artist}`)}
              className="group flex flex-col items-start text-left cursor-pointer border-l border-white/10 hover:border-white pl-4 transition-all duration-300 py-1"
            >
              <div className="text-[10px] font-mono text-slate-500 group-hover:text-slate-300 transition-colors">
                {paddedIndex}
              </div>
              <div className="text-lg font-serif italic text-slate-300 group-hover:text-white transition-colors line-clamp-1 w-full">
                {s.track}
              </div>
              <div className="text-xs font-sans text-slate-500 group-hover:text-slate-400 line-clamp-1 w-full mt-0.5">
                {s.artist}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
