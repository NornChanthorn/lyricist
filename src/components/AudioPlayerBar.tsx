import React, { useRef, useEffect, useState } from "react";
import { Play, Pause, Volume2, VolumeX, Music } from "lucide-react";
import { Track } from "../types";

interface AudioPlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  onPlayToggle: (playing: boolean) => void;
  onTimeChange?: (time: number) => void;
  onDurationChange?: (duration: number) => void;
}

export default function AudioPlayerBar({
  track,
  isPlaying,
  onPlayToggle,
  onTimeChange,
  onDurationChange,
}: AudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Sync play/pause with parent state and handle track change
  useEffect(() => {
    if (!audioRef.current) return;

    if (isPlaying) {
      const audio = audioRef.current;
      const atEnd = audio.ended || (duration > 0 && audio.currentTime >= duration - 0.05);
      if (atEnd) {
        audio.currentTime = 0;
        setCurrentTime(0);
        onTimeChange?.(0);
      }
      audio.play().catch((err) => {
        console.error("Audio playback interrupted/failed:", err);
        onPlayToggle(false);
      });
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, track?.trackId]);

  // When track changes, update source and reset progress
  useEffect(() => {
    if (!audioRef.current || !track?.previewUrl) return;
    
    // Stop current play and load new source
    audioRef.current.pause();
    audioRef.current.src = track.previewUrl;
    audioRef.current.load();
    setCurrentTime(0);
    setDuration(0);
    onTimeChange?.(0);
    onDurationChange?.(0);

    if (isPlaying) {
      audioRef.current.play().catch(() => onPlayToggle(false));
    }
  }, [track?.trackId]);

  // Handle Volume Change
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    const time = audioRef.current.currentTime;
    setCurrentTime(time);
    onTimeChange?.(time);
  };

  const handleLoadedMetadata = () => {
    if (!audioRef.current) return;
    const nextDuration = audioRef.current.duration || 30;
    setDuration(nextDuration);
    onDurationChange?.(nextDuration);
  };

  const handleAudioEnded = () => {
    const endTime = audioRef.current?.duration || currentTime;
    setCurrentTime(endTime);
    onTimeChange?.(endTime);
    onPlayToggle(false);
  };

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || duration === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickRatio = clickX / rect.width;
    const newTime = clickRatio * duration;
    
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
    onTimeChange?.(newTime);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  if (!track) return null;

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      id="global-audio-player-bar"
      className="fixed bottom-0 left-0 right-0 z-50 bg-[#0F0F0F] border-t border-white/10 text-white p-6 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6 px-10"
    >
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleAudioEnded}
      />

      {/* Track info block */}
      <div className="flex items-center gap-4 w-full md:w-1/4 min-w-0">
        <div className="relative w-12 h-12 rounded bg-white/10 overflow-hidden shrink-0 shadow-lg">
          <img
            src={track.artworkUrl100}
            alt={track.trackName}
            className={`w-full h-full object-cover ${isPlaying ? "animate-spin [animation-duration:15s]" : ""}`}
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="min-w-0">
          <h5 className="font-serif italic text-base text-white leading-tight line-clamp-1">
            {track.trackName}
          </h5>
          <p className="font-sans text-xs text-slate-400 line-clamp-1 mt-1 uppercase tracking-wider">
            {track.artistName}
          </p>
        </div>
      </div>

      {/* Player controls & progress block */}
      <div className="flex flex-col items-center gap-2 w-full md:w-2/4">
        {/* Play control, and visual wave */}
        <div className="flex items-center gap-6">
          <button
            id="player-play-toggle"
            onClick={() => onPlayToggle(!isPlaying)}
            className="w-10 h-10 bg-white hover:bg-slate-200 text-black rounded-full shadow-lg transition-all flex items-center justify-center transform active:scale-95"
            title={isPlaying ? "Pause Preview" : "Play Preview"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current text-black" />
            ) : (
              <Play className="w-4 h-4 fill-current text-black ml-0.5" />
            )}
          </button>

          {/* Minimalist active visualizer bars */}
          {isPlaying && (
            <div className="flex items-end gap-0.5 h-4 px-3 bg-white/5 rounded-full py-1">
              {[0.4, 0.8, 0.5, 0.9, 0.3, 0.7, 0.4].map((h, i) => (
                <div
                  key={i}
                  className="w-0.5 bg-white rounded-full animate-pulse"
                  style={{
                    height: `${h * 100}%`,
                    animationDuration: `${0.4 + Math.random() * 0.4}s`,
                    animationDelay: `${i * 0.05}s`,
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Progress Timeline */}
        <div className="flex items-center gap-4 w-full text-[10px] font-mono text-slate-500">
          <span>{formatTime(currentTime)}</span>
          <div
            onClick={handleProgressBarClick}
            className="flex-1 h-[2px] bg-white/10 hover:h-1 rounded-full cursor-pointer relative group transition-all"
            title="Seek position"
          >
            <div
              className="absolute left-0 top-0 bottom-0 bg-white rounded-full transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Volume slider and status badge */}
      <div className="hidden md:flex items-center justify-end gap-4 w-full md:w-1/4 text-slate-400">
        <span className="text-[9px] font-mono border border-white/10 bg-white/5 px-2 py-1 rounded text-slate-400 tracking-wider">
          PREVIEW
        </span>

        <button
          onClick={toggleMute}
          className="hover:text-white transition-colors"
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <input
          id="player-volume-slider"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={isMuted ? 0 : volume}
          onChange={(e) => {
            setVolume(parseFloat(e.target.value));
            setIsMuted(false);
          }}
          className="w-20 h-0.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white outline-none hover:bg-white/20 transition-colors"
          title="Volume"
        />
      </div>
    </div>
  );
}
