"use client";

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
      onNotice("Recording was too short. Hold the button while speaking.");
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
        // User released button before mic permission resolved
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
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        Microphone unavailable in this browser — type your report below (works
        with keyword auto-classification).
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Voice Report (Any Language)
          </p>
          <p className="text-xs text-slate-600">
            Hold to speak up to {MAX_RECORD_SECONDS}s (max 1 MB). Audio is never
            stored.
          </p>
        </div>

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
          className={`select-none rounded-lg px-4 py-2.5 text-sm font-bold text-white shadow-sm transition focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            recording
              ? "bg-rose-600 hover:bg-rose-700"
              : "bg-teal-700 hover:bg-teal-800"
          }`}
        >
          {analyzing
            ? "Transcribing & classifying..."
            : recording
              ? `Recording (${elapsedSec}s / ${MAX_RECORD_SECONDS}s) — Release to send`
              : "Hold to record voice"}
        </button>
      </div>
    </div>
  );
}
