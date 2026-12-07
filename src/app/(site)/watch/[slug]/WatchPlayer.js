"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Download,
  Loader2,
  Lock,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { MEDIA_QUALITY_LABELS } from "@/lib/anime-meta";

const SAVE_INTERVAL_MS = 15000;
const MIN_SAVE_SECONDS = 3;
const RENEW_AHEAD_MS = 5 * 60 * 1000;
const MAX_ERROR_RENEWALS = 2;
const HIDE_CONTROLS_MS = 2800;
const SKIP_SECONDS = 10;
const CLICK_DELAY_MS = 220;

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const SCREEN_MODES = [
  { id: "fit", label: "Fit", objectFit: "object-contain" },
  { id: "crop", label: "Crop", objectFit: "object-cover" },
  { id: "stretch", label: "Stretch", objectFit: "object-fill" },
];

const QUALITY_RANK = { Q1080: 4, Q720: 3, Q360: 2, Q240: 1, UNKNOWN: 0 };

const CENTER_BUTTON =
  "relative grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 sm:h-12 sm:w-12";
const ICON_BUTTON =
  "grid h-9 w-9 place-items-center rounded-lg text-white/85 transition hover:bg-white/10 hover:text-white";
const ROUND_BUTTON =
  "grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white/85 backdrop-blur-sm transition hover:bg-black/65 hover:text-white";
const CHIP =
  "rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white/85 transition hover:bg-white/20 hover:text-white";

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const padded = String(secs).padStart(2, "0");
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${padded}`
    : `${minutes}:${padded}`;
}

function qualityLabel(source) {
  return (
    MEDIA_QUALITY_LABELS[source.quality] ??
    source.label ??
    (source.kind === "HLS" ? "HLS" : "Source")
  );
}

function Pill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
        active
          ? "bg-gold-500 text-night-950 shadow-gold-glow"
          : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

export default function WatchPlayer({
  animeSlug,
  animeTitle,
  episodeId,
  episodeNumber,
  posterUrl,
  sources,
  initialSourceId,
  initialPosition = 0,
  isAuthenticated = false,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const lastSavedRef = useRef(0);
  const completedRef = useRef(false);
  const seekTargetRef = useRef(initialPosition);
  const seekModeRef = useRef("resume");
  const autoPlayRef = useRef(false);
  const renewingRef = useRef(false);
  const errorRenewalsRef = useRef(0);
  const hideTimerRef = useRef(null);
  const clickTimerRef = useRef(null);

  const initialSource = useMemo(
    () =>
      sources.find((entry) => entry.assetId === initialSourceId) ?? sources[0],
    [initialSourceId, sources],
  );

  const [choice, setChoice] = useState("auto");
  const [srcUrl, setSrcUrl] = useState(initialSource.url);
  const [expiresAt, setExpiresAt] = useState(initialSource.expiresAt ?? null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialPosition);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [screenMode, setScreenMode] = useState("fit");
  const [rotation, setRotation] = useState(0);
  const [locked, setLocked] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pipSupported, setPipSupported] = useState(false);
  const [isPip, setIsPip] = useState(false);

  const activeSource =
    choice === "auto"
      ? initialSource
      : sources.find((entry) => entry.assetId === choice) ?? initialSource;

  const qualityOptions = useMemo(() => {
    const grouped = new Map();
    for (const source of sources) {
      const key =
        source.quality === "UNKNOWN"
          ? `label:${source.label ?? source.assetId}`
          : source.quality;
      const existing = grouped.get(key);
      if (!existing || (existing.kind !== "HLS" && source.kind === "HLS")) {
        grouped.set(key, source);
      }
    }
    return [...grouped.values()].sort(
      (a, b) => (QUALITY_RANK[a.quality] ?? 0) - (QUALITY_RANK[b.quality] ?? 0),
    );
  }, [sources]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !srcUrl) return;

    let cancelled = false;
    setReady(false);
    setFailed(false);
    setWaiting(true);
    completedRef.current = false;

    const nativeHls = video.canPlayType("application/vnd.apple.mpegurl");

    if (activeSource.kind === "HLS" && !nativeHls) {
      import("hls.js")
        .then(({ default: Hls }) => {
          if (cancelled) return;
          if (!Hls.isSupported()) {
            setFailed(true);
            return;
          }
          const hls = new Hls({ enableWorker: true });
          hlsRef.current = hls;
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data.fatal) setFailed(true);
          });
          hls.loadSource(srcUrl);
          hls.attachMedia(video);
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        });
    } else {
      video.src = srcUrl;
    }

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeSource.kind, srcUrl]);

  // Seeking at loadedmetadata is unreliable before the media is seekable, so
  // retry until the browser reports a buffer it can jump into. Also restores
  // playback after a quality switch or a signed-URL renewal.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let done = false;

    const finish = () => {
      done = true;
      if (autoPlayRef.current) {
        autoPlayRef.current = false;
        video.play().catch(() => {});
      }
    };

    const apply = () => {
      if (done) return;
      const mediaDuration = video.duration;
      if (!Number.isFinite(mediaDuration) || mediaDuration <= 0) return;

      const target = seekTargetRef.current;
      const precise = seekModeRef.current === "precise";
      if (
        !precise &&
        (target <= MIN_SAVE_SECONDS || target >= mediaDuration - 10)
      ) {
        finish();
        return;
      }
      if (target > 0 && !video.seekable.length) return;
      video.currentTime = Math.min(
        Math.max(target, 0),
        Math.max(mediaDuration - 1, 0),
      );
      finish();
    };

    apply();
    const timer = window.setInterval(() => {
      if (done) {
        window.clearInterval(timer);
        return;
      }
      apply();
    }, 300);

    return () => {
      done = true;
      window.clearInterval(timer);
    };
  }, [srcUrl]);

  const renewSource = useCallback(async () => {
    if (renewingRef.current || activeSource.kind !== "MP4" || !activeSource.assetId) {
      return false;
    }
    renewingRef.current = true;

    const video = videoRef.current;
    if (video) {
      seekTargetRef.current = video.currentTime || seekTargetRef.current;
      seekModeRef.current = "precise";
      autoPlayRef.current = !video.paused && !video.ended;
    }

    try {
      const response = await fetch(
        `/api/media/url?assetId=${encodeURIComponent(activeSource.assetId)}`,
        { cache: "no-store" },
      );
      const body = await response.json().catch(() => null);
      const url = body?.data?.url;
      if (!response.ok || !url) return false;

      setExpiresAt(body.data.expiresAt ?? null);
      setSrcUrl(url);
      return true;
    } catch {
      return false;
    } finally {
      renewingRef.current = false;
    }
  }, [activeSource.assetId, activeSource.kind]);

  useEffect(() => {
    if (!expiresAt || activeSource.kind !== "MP4" || !activeSource.assetId) return;

    const delay = Math.max(expiresAt - Date.now() - RENEW_AHEAD_MS, 30 * 1000);
    const timer = window.setTimeout(renewSource, delay);
    return () => window.clearTimeout(timer);
  }, [expiresAt, renewSource, activeSource.assetId, activeSource.kind]);

  useEffect(() => {
    if (!expiresAt || activeSource.kind !== "MP4" || !activeSource.assetId) return;

    const onVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() >= expiresAt - RENEW_AHEAD_MS / 2
      ) {
        renewSource();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [expiresAt, renewSource, activeSource.assetId, activeSource.kind]);

  const reportProgress = useCallback(
    (completed = false) => {
      if (!isAuthenticated) return;
      const video = videoRef.current;
      if (!video) return;

      const position = Math.floor(video.currentTime || 0);
      if (completed) {
        completedRef.current = true;
      } else {
        if (completedRef.current || video.ended) return;
        if (position < MIN_SAVE_SECONDS) return;
        if (Math.abs(position - lastSavedRef.current) < 5) return;
      }

      lastSavedRef.current = position;

      const body = JSON.stringify({
        episodeId,
        positionSeconds: position,
        durationSeconds: Number.isFinite(video.duration)
          ? Math.floor(video.duration)
          : null,
        completed,
      });

      fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    },
    [episodeId, isAuthenticated],
  );

  useEffect(() => {
    if (!isAuthenticated) return;

    const id = window.setInterval(() => {
      const video = videoRef.current;
      if (video && !video.paused && !video.ended) reportProgress();
    }, SAVE_INTERVAL_MS);

    return () => window.clearInterval(id);
  }, [isAuthenticated, reportProgress]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const flush = () => {
      const video = videoRef.current;
      if (!video || video.currentTime < MIN_SAVE_SECONDS || video.ended) return;

      const body = JSON.stringify({
        episodeId,
        positionSeconds: Math.floor(video.currentTime),
        durationSeconds: Number.isFinite(video.duration)
          ? Math.floor(video.duration)
          : null,
        completed: false,
      });

      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          "/api/progress",
          new Blob([body], { type: "application/json" }),
        );
      }
    };

    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [episodeId, isAuthenticated]);

  useEffect(() => {
    setPipSupported(Boolean(document.pictureInPictureEnabled));
    const video = videoRef.current;
    if (!video) return;

    const enter = () => setIsPip(true);
    const leave = () => setIsPip(false);
    const fullscreenChange = () =>
      setIsFullscreen(document.fullscreenElement === containerRef.current);

    video.addEventListener("enterpictureinpicture", enter);
    video.addEventListener("leavepictureinpicture", leave);
    document.addEventListener("fullscreenchange", fullscreenChange);
    return () => {
      video.removeEventListener("enterpictureinpicture", enter);
      video.removeEventListener("leavepictureinpicture", leave);
      document.removeEventListener("fullscreenchange", fullscreenChange);
    };
  }, []);

  useEffect(
    () => () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);
    },
    [],
  );

  const bumpControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current;
      if (video && !video.paused && !video.ended) {
        setControlsVisible(false);
        setSettingsOpen(false);
      }
    }, HIDE_CONTROLS_MS);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const seekBy = (delta) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    const next = Math.min(
      Math.max(video.currentTime + delta, 0),
      Math.max(video.duration - 0.5, 0),
    );
    video.currentTime = next;
    setCurrentTime(next);
  };

  const handleSeek = (event) => {
    const video = videoRef.current;
    if (!video) return;
    const next = Number(event.target.value);
    video.currentTime = next;
    setCurrentTime(next);
  };

  const applyVolume = (value) => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = value;
    video.muted = value === 0;
    setVolume(value);
    setMuted(value === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  const applyRate = (value) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = value;
    setRate(value);
  };

  const cycleSpeed = () => {
    const index = SPEED_OPTIONS.indexOf(rate);
    applyRate(SPEED_OPTIONS[(index + 1) % SPEED_OPTIONS.length]);
  };

  const selectQuality = (value) => {
    const next = value === "auto" ? initialSource : value;
    if (!next) return;
    if (next.assetId === activeSource.assetId) {
      setChoice(value === "auto" ? "auto" : next.assetId);
      return;
    }

    const video = videoRef.current;
    if (video) {
      seekTargetRef.current = video.currentTime;
      seekModeRef.current = "precise";
      autoPlayRef.current = !video.paused && !video.ended;
    }
    errorRenewalsRef.current = 0;
    setChoice(value === "auto" ? "auto" : next.assetId);
    setSrcUrl(next.url);
    setExpiresAt(next.expiresAt ?? null);
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement === container) {
      document.exitFullscreen().catch(() => {});
    } else {
      container.requestFullscreen().catch(() => {});
    }
  };

  const togglePip = () => {
    const video = videoRef.current;
    if (!video) return;
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => {});
    } else {
      video.requestPictureInPicture().catch(() => {});
    }
  };

  const handleSurfaceClick = () => {
    if (locked) return;
    containerRef.current?.focus({ preventScroll: true });
    if (clickTimerRef.current) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      return;
    }
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      togglePlay();
    }, CLICK_DELAY_MS);
  };

  const handleSurfaceDoubleClick = () => {
    if (locked) return;
    if (clickTimerRef.current) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    toggleFullscreen();
  };

  const handleKeyDown = (event) => {
    if (event.target instanceof HTMLInputElement) return;
    switch (event.key) {
      case " ":
      case "k":
        event.preventDefault();
        togglePlay();
        break;
      case "ArrowLeft":
        event.preventDefault();
        seekBy(-5);
        break;
      case "ArrowRight":
        event.preventDefault();
        seekBy(5);
        break;
      case "ArrowUp":
        event.preventDefault();
        applyVolume(Math.min(1, (videoRef.current?.volume ?? 0) + 0.1));
        break;
      case "ArrowDown":
        event.preventDefault();
        applyVolume(Math.max(0, (videoRef.current?.volume ?? 0) - 0.1));
        break;
      case "m":
        toggleMute();
        break;
      case "f":
        toggleFullscreen();
        break;
      default:
        return;
    }
    bumpControls();
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    if (completedRef.current) return;
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    if (video.currentTime >= video.duration - 5) {
      reportProgress(true);
    }
  };

  const handleMediaError = () => {
    if (
      activeSource.kind === "MP4" &&
      activeSource.assetId &&
      errorRenewalsRef.current < MAX_ERROR_RENEWALS
    ) {
      errorRenewalsRef.current += 1;
      renewSource().then((renewed) => {
        if (!renewed) setFailed(true);
      });
      return;
    }
    setFailed(true);
  };

  const quality = MEDIA_QUALITY_LABELS[activeSource.quality] ?? activeSource.label;
  const sourceLabel = [quality, activeSource.kind].filter(Boolean).join(" · ");
  const qualityText =
    choice === "auto"
      ? `Auto (${qualityLabel(initialSource)})`
      : qualityLabel(activeSource);
  const callbackUrl = `/watch/${animeSlug}?ep=${episodeNumber}`;
  const canDownload = Boolean(activeSource.isDownloadable && activeSource.assetId);
  const objectFitClass =
    SCREEN_MODES.find((mode) => mode.id === screenMode)?.objectFit ??
    "object-contain";
  const chromeVisible = !locked && (controlsVisible || !playing || settingsOpen);

  const chromeClass = `transition-opacity duration-300 ${
    chromeVisible ? "opacity-100" : "pointer-events-none opacity-0"
  }`;

  return (
    <div>
      {failed ? (
        <div className="grid aspect-video place-items-center rounded-2xl border border-white/10 bg-night-950 p-6 text-center">
          <div>
            <AlertTriangle
              className="mx-auto h-8 w-8 text-gold-300"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-semibold text-ink">
              This source could not be loaded
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
              The media source is unavailable right now. Reload the page or try
              again in a moment.
            </p>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          tabIndex={0}
          role="region"
          aria-label={`Video player for episode ${episodeNumber}`}
          onPointerMove={bumpControls}
          onPointerDown={bumpControls}
          onKeyDown={handleKeyDown}
          className={`relative w-full overflow-hidden bg-black outline-none focus-visible:ring-2 focus-visible:ring-gold-500/60 ${
            isFullscreen
              ? "h-screen w-screen rounded-none border-0"
              : "aspect-video rounded-2xl border border-white/10"
          } ${chromeVisible ? "" : "cursor-none"}`}
        >
          <video
            ref={videoRef}
            playsInline
            preload="metadata"
            poster={posterUrl ?? undefined}
            aria-label={`Episode ${episodeNumber}`}
            onClick={handleSurfaceClick}
            onDoubleClick={handleSurfaceDoubleClick}
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              setDuration(video.duration);
              setReady(true);
              setWaiting(false);
              video.playbackRate = rate;
            }}
            onTimeUpdate={handleTimeUpdate}
            onPlay={() => {
              setPlaying(true);
              bumpControls();
            }}
            onPlaying={() => {
              setWaiting(false);
              setReady(true);
            }}
            onPause={() => {
              setPlaying(false);
              setControlsVisible(true);
              reportProgress(false);
            }}
            onEnded={() => {
              setPlaying(false);
              setControlsVisible(true);
              reportProgress(true);
            }}
            onWaiting={() => setWaiting(true)}
            onCanPlay={() => setWaiting(false)}
            onVolumeChange={(event) => {
              setVolume(event.currentTarget.volume);
              setMuted(event.currentTarget.muted);
            }}
            onError={handleMediaError}
            className={`absolute inset-0 h-full w-full bg-black transition-transform duration-300 ${objectFitClass}`}
            style={{ transform: `rotate(${rotation}deg)` }}
          />

          {!ready || waiting ? (
            <span className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-night-950/80 px-3 py-1.5 text-xs text-ink-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                {ready ? "Buffering…" : "Loading source…"}
              </span>
            </span>
          ) : null}

          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/80 via-black/30 to-transparent transition-opacity duration-300 ${
              chromeVisible ? "opacity-100" : "opacity-0"
            }`}
          />

          <p
            className={`pointer-events-none absolute left-0 right-16 top-0 z-20 truncate p-3 pr-2 text-sm font-semibold text-ink drop-shadow-lg sm:p-4 sm:text-base ${chromeClass}`}
          >
            {animeTitle}
            <span className="text-ink-muted"> · E{episodeNumber}</span>
          </p>

          {locked ? (
            <button
              type="button"
              onClick={() => setLocked(false)}
              aria-label="Unlock controls"
              className={`${ROUND_BUTTON} absolute right-3 top-3 z-30 ${
                controlsVisible ? "opacity-100" : "opacity-0"
              } transition-opacity`}
            >
              <Unlock className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <div className={`absolute right-3 top-3 z-30 flex items-center gap-1.5 ${chromeClass}`}>
              {canDownload ? (
                <a
                  href={`/api/media/download/${activeSource.assetId}`}
                  rel="noopener noreferrer"
                  aria-label="Download this episode"
                  className={ROUND_BUTTON}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen((open) => !open);
                  bumpControls();
                }}
                aria-label="Player settings"
                aria-expanded={settingsOpen}
                className={`${ROUND_BUTTON} ${
                  settingsOpen ? "bg-black/70 text-white" : ""
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <div
            className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-5 sm:gap-9 ${chromeClass}`}
          >
            <button
              type="button"
              onClick={() => seekBy(-SKIP_SECONDS)}
              aria-label={`Rewind ${SKIP_SECONDS} seconds`}
              className={`${CENTER_BUTTON} pointer-events-auto`}
            >
              <RotateCcw className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              <span className="absolute inset-0 grid place-items-center pt-0.5 text-[0.6rem] font-bold">
                {SKIP_SECONDS}
              </span>
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
              className="pointer-events-auto grid h-14 w-14 place-items-center rounded-full bg-gold-500 text-night-950 shadow-gold-glow transition hover:bg-gold-400 sm:h-16 sm:w-16"
            >
              {playing ? (
                <Pause className="h-6 w-6 fill-current" aria-hidden="true" />
              ) : (
                <Play
                  className="h-6 w-6 translate-x-0.5 fill-current"
                  aria-hidden="true"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => seekBy(SKIP_SECONDS)}
              aria-label={`Forward ${SKIP_SECONDS} seconds`}
              className={`${CENTER_BUTTON} pointer-events-auto`}
            >
              <RotateCw className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              <span className="absolute inset-0 grid place-items-center pt-0.5 text-[0.6rem] font-bold">
                {SKIP_SECONDS}
              </span>
            </button>
          </div>

          <div
            className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-3 pb-2.5 pt-12 sm:px-4 ${chromeClass}`}
          >
            <div className="flex items-center gap-3">
              <span className="w-10 shrink-0 text-right text-[0.68rem] tabular-nums text-white/85 sm:w-12 sm:text-xs">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                onChange={handleSeek}
                aria-label="Seek"
                className="h-1 w-full flex-1 cursor-pointer accent-gold-500"
              />
              <span className="w-10 shrink-0 text-[0.68rem] tabular-nums text-white/60 sm:w-12 sm:text-xs">
                {formatTime(duration)}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLocked(true)}
                  aria-label="Lock controls"
                  className={ICON_BUTTON}
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={cycleSpeed}
                  aria-label={`Playback speed ${rate}x. Click to change.`}
                  className={CHIP}
                >
                  {rate}x
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? "Unmute" : "Mute"}
                  className={ICON_BUTTON}
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(event) => applyVolume(Number(event.target.value))}
                  aria-label="Volume"
                  className="hidden h-1 w-20 cursor-pointer accent-gold-500 sm:block"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(true);
                    bumpControls();
                  }}
                  aria-label={`Quality: ${qualityText}`}
                  className={`${CHIP} max-w-36 truncate`}
                >
                  {qualityText}
                </button>
                {pipSupported ? (
                  <button
                    type="button"
                    onClick={togglePip}
                    aria-label={isPip ? "Exit picture in picture" : "Picture in picture"}
                    className={`${ICON_BUTTON} ${isPip ? "text-gold-300" : ""}`}
                  >
                    <PictureInPicture2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setRotation((value) => (value + 90) % 360)}
                  aria-label="Rotate video"
                  className={ICON_BUTTON}
                >
                  <RotateCw className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                  className={ICON_BUTTON}
                >
                  {isFullscreen ? (
                    <Minimize className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Maximize className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {settingsOpen && !locked ? (
            <div
              role="dialog"
              aria-label="Player settings"
              className="absolute right-2 top-14 z-40 max-h-[min(75%,22rem)] w-[min(19rem,calc(100%-1rem))] overflow-y-auto rounded-2xl border border-white/10 bg-night-900/95 p-4 shadow-card backdrop-blur-md sm:right-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">Settings</p>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Close settings"
                  className="grid h-7 w-7 place-items-center rounded-full text-ink-muted transition hover:bg-white/10 hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <section className="mt-4">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
                  Quality
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Pill active={choice === "auto"} onClick={() => selectQuality("auto")}>
                    Auto ({qualityLabel(initialSource)})
                  </Pill>
                  {qualityOptions.map((source) => (
                    <Pill
                      key={source.assetId}
                      active={choice === source.assetId}
                      onClick={() => selectQuality(source)}
                    >
                      {qualityLabel(source)}
                    </Pill>
                  ))}
                </div>
              </section>

              <section className="mt-4">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
                  Speed
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SPEED_OPTIONS.map((speed) => (
                    <Pill
                      key={speed}
                      active={rate === speed}
                      onClick={() => applyRate(speed)}
                    >
                      {speed}x
                    </Pill>
                  ))}
                </div>
              </section>

              <section className="mt-4">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
                  Screen
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SCREEN_MODES.map((mode) => (
                    <Pill
                      key={mode.id}
                      active={screenMode === mode.id}
                      onClick={() => setScreenMode(mode.id)}
                    >
                      {mode.label}
                    </Pill>
                  ))}
                </div>
              </section>
            </div>
          ) : null}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle">
        <span>{sourceLabel || "Direct source"}</span>
        {isAuthenticated ? (
          <span>Progress saves automatically</span>
        ) : (
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            className="text-gold-300 transition hover:text-gold-200"
          >
            Sign in to save your progress
          </Link>
        )}
      </div>
    </div>
  );
}
