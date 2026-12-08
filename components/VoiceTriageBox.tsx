"use client";

import { Loader2, Mic, MicOff, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { TriageResult } from "@/lib/schemas";

const MAX_RECORD_SECONDS = 30;
const MAX_AUDIO_BYTES = 1024 * 1024;

interface TriageApiResponse {
  source?: "gemini" | "fallback" | "fallback_needed";
  warning?: string;
  error?: string;
  triage?: TriageResult;
}

interface VoiceTriageBoxProps {
  assetName: string;
  disabled?: boolean;
  onTriaged: (result: {
    triage: TriageResult;
    source: "gemini" | "fallback";
    warning?: string;
  }) => void;
  onNotice: (message: string) => void;
}

export function VoiceTriageBox({
  assetName,
  disabled = false,
  onTriaged,
  onNotice,
}: VoiceTriageBoxProps) {
  const [micSupported, setMicSupported] = useState(true);
  const [recording, setRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeRef = useRef(false);

  useEffect(() => {
    const supported =
      typeof window !== "undefined" &&
      typeof MediaRecorder !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia);
    setMicSupported(supported);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function cleanupMedia() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    activeRef.current = false;
    setRecording(false);
  }

  async function uploadAudioBlob(blob: Blob) {
    if (blob.size === 0) {
      onNotice("Recording was too short. Hold the mic button while speaking.");
      return;
    }
    if (blob.size > MAX_AUDIO_BYTES) {
      onNotice("Recording exceeded the 1 MB limit. Please record a shorter clip.");
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("audio", blob, "report.webm");
      formData.append("assetName", assetName);

      const res = await fetch("/api/triage", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as TriageApiResponse;
      if (!res.ok) {
        onNotice(data.error ?? "Could not process voice recording.");
        return;
      }

      if (data.source === "fallback_needed" || !data.triage) {
        onNotice(
          data.warning ??
            "AI voice transcription is unavailable. Please type your description below.",
        );
        return;
      }

      onTriaged({
        triage: data.triage,
        source: data.source === "gemini" ? "gemini" : "fallback",
        warning: data.warning,
      });
    } catch {
      onNotice("Network error while sending voice recording. Use text below.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function startRecording() {
    if (disabled || analyzing || activeRef.current || !micSupported) return;
    activeRef.current = true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!activeRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      chunksRef.current = [];
      setElapsedSec(0);

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        cleanupMedia();
        void uploadAudioBlob(blob);
      };

      recorder.start();
      setRecording(true);

      const startedAt = Date.now();
      timerRef.current = setInterval(() => {
        const secs = Math.floor((Date.now() - startedAt) / 1000);
        setElapsedSec(secs);
        if (secs >= MAX_RECORD_SECONDS) {
          stopRecording();
        }
      }, 250);
    } catch {
      cleanupMedia();
      setMicSupported(false);
      onNotice("Microphone access unavailable — please use the text box below.");
    }
  }

  function stopRecording() {
    activeRef.current = false;
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    } else {
      cleanupMedia();
    }
  }

  if (!micSupported) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        <MicOff className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <span>
          Microphone unavailable in this browser — type your report below
          (auto-classifies with keywords).
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-slate-900 bg-gradient-to-br from-violet-100 via-fuchsia-50 to-amber-50 px-4 py-6 text-center shadow-[3px_3px_0px_0px_#0f172a]">
      <p className="text-sm font-bold text-slate-950">
        Hold to record in any language
      </p>
      <p className="mt-0.5 text-xs font-medium text-slate-700">
        Up to {MAX_RECORD_SECONDS}s (max 1 MB). Audio is never stored.
      </p>

      <div className="relative mt-5 flex items-center justify-center">
        {recording && (
          <span
            aria-hidden="true"
            className="absolute h-28 w-28 animate-ping rounded-full bg-rose-400/50 motion-reduce:animate-none"
          />
        )}
        <button
          type="button"
          disabled={disabled || analyzing}
          onPointerDown={startRecording}
          onPointerUp={stopRecording}
          onPointerCancel={stopRecording}
          onPointerLeave={() => {
            if (recording) stopRecording();
          }}
          onKeyDown={(e) => {
            if ((e.key === " " || e.key === "Enter") && !e.repeat) {
              e.preventDefault();
              void startRecording();
            }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              stopRecording();
            }
          }}
          aria-pressed={recording}
          aria-label={
            analyzing
              ? "Transcribing and classifying voice recording"
              : recording
                ? `Recording ${elapsedSec} of ${MAX_RECORD_SECONDS} seconds. Release to send.`
                : "Hold to record voice report"
          }
          className={`relative flex h-24 w-24 select-none flex-col items-center justify-center rounded-full border-2 border-slate-900 text-white shadow-[4px_4px_0px_0px_#0f172a] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime-300 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
            recording
              ? "scale-105 bg-rose-500 hover:bg-rose-600"
              : "bg-gradient-to-br from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500"
          }`}
        >
          {analyzing ? (
            <Loader2
              className="h-8 w-8 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : recording ? (
            <Square className="h-7 w-7 fill-current" aria-hidden="true" />
          ) : (
            <Mic className="h-8 w-8" aria-hidden="true" />
          )}
        </button>
      </div>

      <p
        aria-live="polite"
        className="mt-3 min-h-[20px] text-xs font-semibold text-slate-700"
      >
        {analyzing
          ? "Transcribing & classifying..."
          : recording
            ? `Recording ${elapsedSec}s / ${MAX_RECORD_SECONDS}s — release to send`
            : "Press and hold mic button"}
      </p>
    </div>
  );
}
