import {
  BookOpen,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Work } from '../types/library';
import { CalmAudioPreviewEngine } from '../utils/audioSynth';
import { resolveCloudLink } from '../utils/cloudResolver';
import { formatDuration } from '../utils/libraryUtils';

interface AudioPlayerBarProps {
  track: Work | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPause: () => void;
  onOpenNotes: (work: Work) => void;
  onClose: () => void;
}

const SPEEDS = [1, 1.25, 1.5, 2];

export function AudioPlayerBar({
  track,
  isPlaying,
  onTogglePlay,
  onPause,
  onOpenNotes,
  onClose,
}: AudioPlayerBarProps) {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(track?.durationSec || 600);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [audioLoadError, setAudioLoadError] = useState(false);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<CalmAudioPreviewEngine | null>(null);

  const resolved = track ? resolveCloudLink(track.cloudUrl, 'audio') : null;
  const useNativeHtmlAudio = Boolean(resolved?.isDirectAudio && resolved?.streamUrl && !audioLoadError);
  const speed = SPEEDS[speedIndex];

  // Reset state when track changes
  useEffect(() => {
    setCurrentTime(0);
    setDuration(track?.durationSec && track.durationSec > 0 ? track.durationSec : 600);
    setAudioLoadError(false);
  }, [track?.id, track?.durationSec]);

  // Manage native HTML5 audio playback when direct MP3/Dropbox stream exists
  useEffect(() => {
    const el = audioElRef.current;
    if (!el || !useNativeHtmlAudio) return;

    el.playbackRate = speed;
    el.muted = muted;

    if (isPlaying) {
      el.play().catch(() => {
        setAudioLoadError(true);
      });
    } else {
      el.pause();
    }
  }, [isPlaying, useNativeHtmlAudio, speed, muted, track?.id]);

  // Manage calm acoustic preview playback + timer when no direct MP3 stream exists
  useEffect(() => {
    if (!track || useNativeHtmlAudio) {
      synthRef.current?.stop();
      return;
    }

    if (!synthRef.current) {
      synthRef.current = new CalmAudioPreviewEngine();
    }

    if (isPlaying) {
      if (!muted) {
        synthRef.current.start(track.demoAudioTone ?? 'lecture', 0.35);
      } else {
        synthRef.current.stop();
      }

      const tickMs = 250;
      const timer = window.setInterval(() => {
        setCurrentTime((prev) => {
          const next = prev + (tickMs / 1000) * speed;
          if (next >= duration) {
            onPause();
            return 0;
          }
          return next;
        });
      }, tickMs);

      return () => {
        window.clearInterval(timer);
        synthRef.current?.stop();
      };
    }

    synthRef.current.stop();
    return undefined;
  }, [track, isPlaying, useNativeHtmlAudio, muted, speed, duration, onPause]);

  useEffect(() => {
    return () => {
      synthRef.current?.dispose();
    };
  }, []);

  if (!track) return null;

  const seekTo = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(duration, nextSec));
    setCurrentTime(clamped);
    if (useNativeHtmlAudio && audioElRef.current) {
      audioElRef.current.currentTime = clamped;
    }
  };

  return (
    <aside
      aria-label="المشغل الصوتي"
      data-testid="audio-player-bar"
      className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#D8D6CE] shadow-lg"
    >
      {useNativeHtmlAudio && resolved?.streamUrl && (
        <audio
          ref={audioElRef}
          src={resolved.streamUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => onPause()}
          onError={() => setAudioLoadError(true)}
        />
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 sm:gap-6">
        {/* Track Info */}
        <div className="min-w-0 flex-1 max-w-xs">
          <p className="font-editorial text-base sm:text-lg font-bold text-[#111315] truncate">
            {track.title}
          </p>
          <p className="text-xs text-[#666E7A] truncate">
            {track.authorName} · {resolved?.providerLabel}
          </p>
        </div>

        {/* Core Playback Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => seekTo(currentTime - 15)}
            aria-label="تأخير 15 ثانية"
            className="hidden sm:flex p-2 text-[#4B525E] hover:text-[#111315] rounded-lg min-h-[40px] min-w-[40px] items-center justify-center"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل الصوت'}
            className="w-10 h-10 rounded-full bg-[#1B3B6F] hover:bg-[#142D57] text-white flex items-center justify-center transition-colors shrink-0"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current mr-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => seekTo(currentTime + 15)}
            aria-label="تقديم 15 ثانية"
            className="hidden sm:flex p-2 text-[#4B525E] hover:text-[#111315] rounded-lg min-h-[40px] min-w-[40px] items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Scrub Bar (Desktop/Tablet) */}
        <div className="hidden md:flex items-center gap-3 flex-1 max-w-md">
          <span className="text-xs text-[#525866] tabular-nums w-11 text-left">
            {formatDuration(currentTime)}
          </span>
          <label htmlFor="audio-seek" className="sr-only">
            شريط التقدم الصوتي
          </label>
          <input
            id="audio-seek"
            type="range"
            min={0}
            max={Math.max(1, Math.round(duration))}
            value={Math.round(currentTime)}
            onChange={(e) => seekTo(Number(e.target.value))}
            className="flex-1 accent-[#1B3B6F] cursor-pointer h-1.5"
          />
          <span className="text-xs text-[#525866] tabular-nums w-11">
            {formatDuration(duration)}
          </span>
        </div>

        {/* Speed, Mute, Notes, External Cloud & Close */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSpeedIndex((i) => (i + 1) % SPEEDS.length)}
            aria-label={`تغيير سرعة التشغيل الحالية ${speed}x`}
            className="px-2.5 py-1.5 text-xs font-medium text-[#111315] bg-[#F2F1EC] hover:bg-[#E5E4DC] rounded-md tabular-nums whitespace-nowrap min-h-[36px]"
          >
            {speed}x
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
            className="hidden sm:flex p-2 text-[#4B525E] hover:text-[#111315] rounded-lg min-h-[40px] min-w-[40px] items-center justify-center"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => onOpenNotes(track)}
            aria-label="عرض ملخص الحلقة والنص"
            className="p-2 text-[#4B525E] hover:text-[#1B3B6F] rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <BookOpen className="w-4 h-4" />
          </button>

          {track.cloudUrl && (
            <a
              href={track.cloudUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="فتح الملف الصوتي في السحابة"
              className="hidden sm:flex p-2 text-[#4B525E] hover:text-[#1B3B6F] rounded-lg min-h-[40px] min-w-[40px] items-center justify-center"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المشغل الصوتي"
            className="p-2 text-[#525866] hover:text-[#111315] rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
