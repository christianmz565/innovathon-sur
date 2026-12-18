import { useCallback, useEffect, useRef, useState } from "react";
import { API_ROUTES } from "../../shared/config";
import {
  ApiErrorResponseSchema,
  VoiceCommandResponseSchema,
  type VoiceCommandResponse,
  type WebMcpToolCall,
} from "../../shared/protocol";
import type { ToolInvocationSource } from "./useWebMcpTools";

export type VoiceCommandStatus = "idle" | "recording" | "processing" | "error";

interface UseVoiceCommandOptions {
  readonly onToolCall: (
    toolCall: WebMcpToolCall,
    source: ToolInvocationSource,
  ) => Promise<unknown>;
}

function pickSupportedAudioMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") {
    return null;
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "";
}

export function useVoiceCommand({ onToolCall }: UseVoiceCommandOptions) {
  const [status, setStatus] = useState<VoiceCommandStatus>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [lastReasoning, setLastReasoning] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const onToolCallRef = useRef(onToolCall);
  onToolCallRef.current = onToolCall;

  const cleanupAudioResources = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    recorderRef.current = null;
    setAudioLevel(0);
  }, []);

  useEffect(() => cleanupAudioResources, [cleanupAudioResources]);

  const processApiResponse = useCallback(async (response: Response) => {
    const rawBody: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const apiErr = ApiErrorResponseSchema.safeParse(rawBody);
      if (apiErr.success) {
        if (apiErr.data.transcript) {
          setLastTranscript(apiErr.data.transcript);
        }
        throw new Error(apiErr.data.message);
      }
      throw new Error(`Error HTTP ${response.status} al consultar Workers AI.`);
    }

    const parsed = VoiceCommandResponseSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new Error("Respuesta inválida del enrutador Workers AI → WebMCP.");
    }

    const data: VoiceCommandResponse = parsed.data;
    setLastTranscript(data.transcript);
    setLastReasoning(data.reasoning);
    await onToolCallRef.current(data.toolCall, data.source);
    setStatus("idle");
  }, []);

  const startRecording = useCallback(async () => {
    setErrorMessage(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setStatus("error");
      setErrorMessage(
        "Este navegador no expone micrófono (requiere HTTPS o localhost). Usa la caja de Comando WebMCP.",
      );
      return;
    }

    const mimeType = pickSupportedAudioMimeType();
    if (mimeType === null) {
      setStatus("error");
      setErrorMessage(
        "MediaRecorder no está soportado en este navegador. Usa la caja de Comando WebMCP.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      // Live RMS audio level for mic waveform
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const buffer = new Uint8Array(analyser.frequencyBinCount);

      const tickMeter = () => {
        analyser.getByteTimeDomainData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i += 1) {
          const sample = ((buffer[i] ?? 128) - 128) / 128;
          sum += sample * sample;
        }
        const rms = Math.sqrt(sum / buffer.length);
        setAudioLevel(Math.min(1, rms * 4.5));
        rafRef.current = window.requestAnimationFrame(tickMeter);
      };
      tickMeter();

      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      });

      recorder.addEventListener("stop", () => {
        const finalType = recorder.mimeType || mimeType || "audio/webm";
        const audioBlob = new Blob(chunksRef.current, { type: finalType });
        cleanupAudioResources();

        if (audioBlob.size === 0) {
          setStatus("error");
          setErrorMessage("No se grabó audio. Vuelve a pulsar el micrófono y habla claro.");
          return;
        }

        setStatus("processing");
        const formData = new FormData();
        formData.append("audio", audioBlob, "comando.webm");

        void fetch(API_ROUTES.voiceCommand, {
          method: "POST",
          body: formData,
        })
          .then(processApiResponse)
          .catch((err: unknown) => {
            setStatus("error");
            setErrorMessage(
              err instanceof Error
                ? err.message
                : "Error procesando el comando de voz.",
            );
          });
      });

      recorder.start();
      setStatus("recording");
    } catch (err) {
      cleanupAudioResources();
      setStatus("error");
      setErrorMessage(
        err instanceof Error
          ? `Permiso de micrófono rechazado: ${err.message}`
          : "No se pudo abrir el micrófono.",
      );
    }
  }, [cleanupAudioResources, processApiResponse]);

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state === "recording") {
      recorder.stop();
    }
  }, []);

  const submitTextCommand = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (trimmed.length < 2) {
        setStatus("error");
        setErrorMessage("Escribe un comando en español para enviar a Workers AI.");
        return;
      }
      setErrorMessage(null);
      setStatus("processing");
      try {
        const response = await fetch(API_ROUTES.textCommand, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: trimmed }),
        });
        await processApiResponse(response);
      } catch (err) {
        setStatus("error");
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Error procesando el comando de texto con Workers AI.",
        );
      }
    },
    [processApiResponse],
  );

  return {
    status,
    audioLevel,
    lastTranscript,
    lastReasoning,
    errorMessage,
    clearError: () => {
      setErrorMessage(null);
      if (status === "error") {
        setStatus("idle");
      }
    },
    startRecording,
    stopRecording,
    submitTextCommand,
  };
}
