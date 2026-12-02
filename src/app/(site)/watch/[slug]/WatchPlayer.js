"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2 } from "lucide-react";
import { MEDIA_QUALITY_LABELS } from "@/lib/anime-meta";

const SAVE_INTERVAL_MS = 15000;
const MIN_SAVE_SECONDS = 3;
const RENEW_AHEAD_MS = 5 * 60 * 1000;
const MAX_ERROR_RENEWALS = 2;

export default function WatchPlayer({
  animeSlug,
  episodeId,
  episodeNumber,
  posterUrl,
  source,
  initialPosition = 0,
  isAuthenticated = false,
}) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const lastSavedRef = useRef(0);
  const completedRef = useRef(false);
  const resumeRef = useRef(initialPosition);
  const renewingRef = useRef(false);
  const errorRenewalsRef = useRef(0);
  const [srcUrl, setSrcUrl] = useState(source.url);
  const [expiresAt, setExpiresAt] = useState(source.expiresAt ?? null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !srcUrl) return;

    let cancelled = false;
    setReady(false);
    setFailed(false);
    completedRef.current = false;

    const handleLoadedMetadata = () => {
      setReady(true);
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);

    const nativeHls = video.canPlayType("application/vnd.apple.mpegurl");

    if (source.kind === "HLS" && !nativeHls) {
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
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [source.kind, srcUrl]);

  // Seeking at loadedmetadata is unreliable before the media is seekable, so
  // retry until the browser reports a buffer it can jump into.
  useEffect(() => {
    const target = resumeRef.current;
    if (target <= MIN_SAVE_SECONDS) return;
    const video = videoRef.current;
    if (!video) return;

    let done = false;
    const apply = () => {
      if (done) return;
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      if (target >= duration - 10) {
        done = true;
        return;
      }
      if (!video.seekable.length) return;
      video.currentTime = target;
      done = true;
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

  // Signed MP4 URLs expire. Renew them ahead of time and keep the current
  // position so playback continues from the same spot on the new URL.
  const renewSource = useCallback(async () => {
    if (renewingRef.current || source.kind !== "MP4" || !source.assetId) {
      return false;
    }
    renewingRef.current = true;

    const video = videoRef.current;
    if (video) resumeRef.current = video.currentTime || resumeRef.current;

    try {
      const response = await fetch(
        `/api/media/url?assetId=${encodeURIComponent(source.assetId)}`,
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
  }, [source.assetId, source.kind]);

  useEffect(() => {
    if (!expiresAt || source.kind !== "MP4" || !source.assetId) return;

    const delay = Math.max(expiresAt - Date.now() - RENEW_AHEAD_MS, 30 * 1000);
    const timer = window.setTimeout(renewSource, delay);
    return () => window.clearTimeout(timer);
  }, [expiresAt, renewSource, source.assetId, source.kind]);

  useEffect(() => {
    if (!expiresAt || source.kind !== "MP4" || !source.assetId) return;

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
  }, [expiresAt, renewSource, source.assetId, source.kind]);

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

  const handleTimeUpdate = () => {
    if (completedRef.current) return;
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) {
      return;
    }
    if (video.currentTime >= video.duration - 5) {
      reportProgress(true);
    }
  };

  const handleMediaError = () => {
    if (
      source.kind === "MP4" &&
      source.assetId &&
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

  const quality = MEDIA_QUALITY_LABELS[source.quality] ?? source.label;
  const sourceLabel = [quality, source.kind].filter(Boolean).join(" · ");
  const callbackUrl = `/watch/${animeSlug}?ep=${episodeNumber}`;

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
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
          <video
            ref={videoRef}
            controls
            playsInline
            preload="metadata"
            poster={posterUrl ?? undefined}
            aria-label={`Episode ${episodeNumber}`}
            onLoadedData={() => setReady(true)}
            onTimeUpdate={handleTimeUpdate}
            onPause={() => reportProgress(false)}
            onEnded={() => reportProgress(true)}
            onError={handleMediaError}
            className="aspect-video w-full bg-black"
          />
          {!ready ? (
            <span className="pointer-events-none absolute inset-0 grid place-items-center bg-night-950/50">
              <span className="inline-flex items-center gap-2 rounded-full bg-night-950/80 px-3 py-1.5 text-xs text-ink-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Loading source…
              </span>
            </span>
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
