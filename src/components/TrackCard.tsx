import React from "react";
import { Play, Pause, FileText, Music, Clock } from "lucide-react";
import { Track } from "../types";

interface TrackCardProps {
  key?: any;
  track: Track;
  isPlaying: boolean;
  isSelected: boolean;
  onPlayToggle: () => void;
  onSelectLyrics: () => void;
}

export default function TrackCard({
  track,
  isPlaying,
  isSelected,
  onPlayToggle,
  onSelectLyrics,
}: TrackCardProps) {
  // Format millisecond duration into mm:ss
  const formatDuration = (ms?: number) => {
    if (!ms) return "";
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  return (
    <div
      id={`track-card-${track.trackId}`}
      className={`group relative flex flex-col p-5 bg-white/5 backdrop-blur-md rounded-xl border transition-all duration-300 ${
        isSelected
          ? "border-white/40 bg-white/10 shadow-lg shadow-white/5 ring-1 ring-white/20"
          : "border-white/10 hover:border-white/25 hover:bg-white/10 shadow-sm"
      }`}
    >
      <div className="flex gap-4">
        {/* Album Artwork & Play Trigger */}
        <div className="relative w-16 h-16 rounded-md overflow-hidden bg-white/10 shrink-0 group-hover:scale-[1.02] transition-transform duration-300">
          <img
            src={track.artworkUrl100.replace("100x100bb", "240x240bb")}
            alt={`${track.trackName} Album Artwork`}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
            loading="lazy"
          />
          {track.previewUrl && (
            <button
              id={`play-btn-${track.trackId}`}
              onClick={onPlayToggle}
              className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              aria-label={isPlaying ? "Pause music preview" : "Play music preview"}
            >
              <div className="p-2 bg-white text-black rounded-full shadow-lg transform scale-90 hover:scale-105 transition-all">
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </div>
            </button>
          )}
        </div>

        {/* Track Details */}
        <div className="flex flex-col min-w-0 flex-1 justify-center">
          <h4 className="font-serif italic text-lg text-white leading-tight line-clamp-1 group-hover:text-white transition-colors">
            {track.trackName}
          </h4>
          <p className="font-sans text-xs text-slate-400 line-clamp-1 mt-0.5">
            {track.artistName}
          </p>
          {track.collectionName && (
            <p className="font-sans text-[11px] text-slate-500 line-clamp-1 mt-0.5 italic">
              {track.collectionName}
            </p>
          )}

          <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-500">
            {track.primaryGenreName && (
              <span className="flex items-center gap-1 font-mono">
                <Music className="w-2.5 h-2.5" />
                {track.primaryGenreName}
              </span>
            )}
            {track.trackTimeMillis && (
              <span className="flex items-center gap-1 font-mono">
                <Clock className="w-2.5 h-2.5" />
                {formatDuration(track.trackTimeMillis)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Buttons Block */}
      <div className="flex gap-2 mt-4 pt-3 border-t border-white/10">
        {track.previewUrl && (
          <button
            id={`play-preview-${track.trackId}`}
            onClick={onPlayToggle}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full font-mono text-[10px] tracking-wider uppercase transition-all ${
              isPlaying
                ? "bg-white text-black font-bold"
                : "bg-white/10 hover:bg-white/15 text-white/90 border border-white/5"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3 h-3" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                Preview
              </>
            )}
          </button>
        )}
        <button
          id={`view-lyrics-${track.trackId}`}
          onClick={onSelectLyrics}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full font-mono text-[10px] tracking-wider uppercase font-bold transition-all ${
            isSelected
              ? "bg-white text-black"
              : "bg-white/15 text-white hover:bg-white/20"
          }`}
        >
          <FileText className="w-3 h-3" />
          Lyrics
        </button>
      </div>
    </div>
  );
}
