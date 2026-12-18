import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Cpu,
  Loader2,
  Mic,
  Play,
  Send,
  Sparkles,
  Square,
  Terminal,
  X,
} from "lucide-react";
import { DEMO_VOICE_COMMANDS } from "../../shared/config";
import type { WebMcpToolCall } from "../../shared/protocol";
import type { VoiceCommandStatus } from "../hooks/useVoiceCommand";
import type {
  ToolInvocationSource,
  WebMcpAvailability,
  WebMcpCallLogEntry,
  WebMcpToolMetadata,
} from "../hooks/useWebMcpTools";

interface VoiceWebMcpBarProps {
  readonly voiceStatus: VoiceCommandStatus;
  readonly audioLevel: number;
  readonly lastTranscript: string | null;
  readonly lastReasoning: string | null;
  readonly voiceError: string | null;
  readonly webMcpAvailability: WebMcpAvailability;
  readonly toolCatalog: readonly WebMcpToolMetadata[];
  readonly toolCallLog: readonly WebMcpCallLogEntry[];
  readonly onStartRecording: () => void;
  readonly onStopRecording: () => void;
  readonly onSubmitTextCommand: (text: string) => Promise<void>;
  readonly onClearError: () => void;
  readonly onExecuteInspectorTool: (
    toolCall: WebMcpToolCall,
    source: ToolInvocationSource,
  ) => Promise<unknown>;
}

export function VoiceWebMcpBar({
  voiceStatus,
  audioLevel,
  lastTranscript,
  lastReasoning,
  voiceError,
  webMcpAvailability,
  toolCatalog,
  toolCallLog,
  onStartRecording,
  onStopRecording,
  onSubmitTextCommand,
  onClearError,
  onExecuteInspectorTool,
}: VoiceWebMcpBarProps) {
  const [commandInput, setCommandInput] = useState("");
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [transcriptToastVisible, setTranscriptToastVisible] = useState(false);

  useEffect(() => {
    if (!lastTranscript) {
      return;
    }
    setTranscriptToastVisible(true);
    const timer = window.setTimeout(() => setTranscriptToastVisible(false), 5200);
    return () => window.clearTimeout(timer);
  }, [lastTranscript]);

  const handleTextSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!commandInput.trim() || voiceStatus === "processing") {
      return;
    }
    const text = commandInput;
    setCommandInput("");
    await onSubmitTextCommand(text);
  };

  const isRecording = voiceStatus === "recording";
  const isProcessing = voiceStatus === "processing";

  return (
    <div className="relative flex flex-1 items-center gap-1.5 min-w-0">
      {/* Expandable W3C WebMCP Tool Inspector Popover (positioned clear of Right Dock on desktop) */}
      {inspectorOpen ? (
        <div className="surko-scroll fixed right-3 bottom-19 left-3 z-40 max-h-[58vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#151913]/96 p-4 text-[#f8f4ea] backdrop-blur-xl lg:right-[400px]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#52b788]" />
              <h3 className="font-display text-sm font-bold text-[#f8f4ea]">
                Inspector W3C WebMCP · {toolCatalog.length} herramientas
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-[#dfd4bd]">
                {webMcpAvailability === "native-browser"
                  ? "document.modelContext activo"
                  : "Modo Inspector Surko"}
              </span>
              <button
                type="button"
                onClick={() => setInspectorOpen(false)}
                aria-label="Cerrar Inspector WebMCP"
                className="cursor-pointer rounded-lg p-1 text-[#dfd4bd] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 1-Click Demo Prompts for Solo Testing */}
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#dfd4bd]">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Prueba rápida IA → WebMCP:
            </span>
            {DEMO_VOICE_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                disabled={isProcessing}
                onClick={() => void onSubmitTextCommand(cmd)}
                className="cursor-pointer rounded-full border border-white/15 bg-[#1d231a] px-2.5 py-1 text-[11px] font-medium text-[#f8f4ea] hover:border-[#52b788] hover:bg-[#243326] disabled:opacity-45"
              >
                &ldquo;{cmd}&rdquo;
              </button>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            {/* Registered Tool Catalog */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#dfd4bd]">Contratos registrados</div>
              {toolCatalog.map((tool) => (
                <div
                  key={tool.name}
                  className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-[#1d231a] px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-amber-300">
                      {tool.name}
                    </div>
                    <p className="text-[11px] leading-snug text-[#dfd4bd]/80">
                      {tool.description}
                    </p>
                  </div>
                  {tool.name === "consultar_economia_campana" ? (
                    <button
                      type="button"
                      onClick={() =>
                        void onExecuteInspectorTool(
                          { toolName: "consultar_economia_campana", args: {} },
                          "inspector",
                        )
                      }
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#2d6a4f] px-2 py-1 text-[10px] font-bold text-[#f8f4ea] hover:bg-[#3fa374]"
                    >
                      <Play className="h-3 w-3" /> Ejecutar
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            {/* Live Invocation Log */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#dfd4bd]">
                Invocaciones en vivo ({toolCallLog.length})
              </div>
              {toolCallLog.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 p-4 text-center text-xs text-[#dfd4bd]/65">
                  Usa Voz IA, escribe un comando en español o pulsa una prueba rápida para ver el JSON estructurado.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {toolCallLog.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-white/10 bg-[#1d231a] p-2.5 font-mono text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#52b788]">{entry.toolName}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                            entry.status === "success"
                              ? "bg-emerald-500/20 text-emerald-200"
                              : entry.status === "error"
                                ? "bg-red-500/20 text-red-200"
                                : "bg-amber-500/20 text-amber-200"
                          }`}
                        >
                          {entry.source} · {entry.status}
                        </span>
                      </div>
                      <pre className="mt-1 whitespace-pre-wrap break-all text-[10px] text-[#dfd4bd]">
                        args: {JSON.stringify(entry.args)}
                      </pre>
                      {entry.result !== undefined ? (
                        <pre className="mt-1 whitespace-pre-wrap break-all text-[10px] text-emerald-200">
                          result: {JSON.stringify(entry.result)}
                        </pre>
                      ) : null}
                      {entry.errorMessage ? (
                        <div className="mt-1 font-sans text-[11px] text-red-200">
                          {entry.errorMessage}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {lastTranscript ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px] text-[#dfd4bd]">
              <span>
                <strong className="text-[#52b788]">Último comando:</strong> &ldquo;{lastTranscript}&rdquo;
              </span>
              {lastReasoning ? <span className="opacity-75">{lastReasoning}</span> : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Inline Floating Transcript Confirmation Pill when Inspector is closed */}
      {!inspectorOpen && !voiceError && transcriptToastVisible && lastTranscript ? (
        <div className="fixed bottom-19 left-1/2 z-30 flex max-w-xl -translate-x-1/2 items-center gap-2 rounded-xl border border-[#52b788]/50 bg-[#151913]/94 px-3.5 py-1.5 text-xs text-[#f8f4ea] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#52b788]" />
          <span className="truncate">
            <strong className="text-[#52b788]">IA → WebMCP:</strong> &ldquo;{lastTranscript}&rdquo;
          </span>
          {toolCallLog[0] ? (
            <span className="shrink-0 rounded-full bg-[#2d6a4f] px-2 py-0.5 font-mono text-[10px] font-bold text-[#f8f4ea]">
              {toolCallLog[0].toolName}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setTranscriptToastVisible(false)}
            aria-label="Cerrar transcripción"
            className="cursor-pointer text-[#dfd4bd]/70 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Inline Floating Error Toast above Bottom Bar */}
      {voiceError ? (
        <div className="fixed right-3 bottom-20 z-40 flex max-w-md items-center justify-between gap-2 rounded-xl border border-red-400/50 bg-red-950/92 px-3 py-2 text-xs text-red-100">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-300" />
            <span>{voiceError}</span>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="cursor-pointer font-bold underline"
          >
            Cerrar
          </button>
        </div>
      ) : null}

      {/* Mic Button */}
      <button
        type="button"
        disabled={isProcessing}
        onClick={isRecording ? onStopRecording : onStartRecording}
        title="Habla en español (Cloudflare Workers AI Whisper → W3C WebMCP)"
        className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
          isRecording
            ? "bg-red-600 text-white"
            : "bg-amber-500 text-[#151913] hover:bg-amber-400"
        } disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {isProcessing ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="hidden sm:inline">IA...</span>
          </>
        ) : isRecording ? (
          <>
            <Square className="h-3 w-3 fill-current" />
            <span>Parar</span>
            <span className="flex h-3.5 items-end gap-0.5">
              {[0.5, 0.9, 1, 0.7].map((w, idx) => (
                <span
                  key={idx}
                  className="w-0.5 rounded-full bg-white"
                  style={{ height: `${Math.max(3, Math.round(audioLevel * w * 14))}px` }}
                />
              ))}
            </span>
          </>
        ) : (
          <>
            <Mic className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Voz IA</span>
          </>
        )}
      </button>

      {/* Compact Command Input */}
      <form onSubmit={handleTextSubmit} className="flex min-w-[130px] flex-1 items-center gap-1">
        <input
          type="text"
          value={commandInput}
          onChange={(e) => {
            setCommandInput(e.target.value);
            if (voiceError) onClearError();
          }}
          placeholder='Ej: "Adopta 2 surcos de ajo para La Caleta"'
          className="w-full rounded-xl border border-white/12 bg-[#11150f] px-2.5 py-1.5 text-xs text-[#f8f4ea] placeholder:text-[#dfd4bd]/45 focus:border-[#52b788] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isProcessing || commandInput.trim().length < 2}
          aria-label="Enviar comando IA WebMCP"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#2d6a4f] text-[#f8f4ea] transition hover:bg-[#3fa374] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>

      {/* Inspector Popover Toggle */}
      <button
        type="button"
        onClick={() => setInspectorOpen((prev) => !prev)}
        className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#1d231a] px-2.5 py-1.5 text-xs font-semibold text-[#f8f4ea] transition hover:border-[#52b788]"
      >
        <Cpu className="h-3.5 w-3.5 text-[#52b788]" />
        <span className="hidden md:inline">WebMCP</span>
        <span className="rounded-full bg-[#2d6a4f] px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums">
          {toolCallLog.length}
        </span>
        {inspectorOpen ? (
          <ChevronDown className="h-3.5 w-3.5" />
        ) : (
          <ChevronUp className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}
