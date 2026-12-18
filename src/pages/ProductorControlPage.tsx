import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  KeyRound,
  MapPin,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sprout,
  Users,
  Zap,
} from "lucide-react";
import {
  CAMPANA_METADATA,
  DEFAULT_ROOM_ID,
  STAGE_B2B_BATCH_PRESETS,
} from "../../shared/config";
import {
  formatPen,
  HITO_DEFINITIONS,
  MAX_CAMPAIGN_DAYS,
  MIN_VIABLE_SURCOS,
} from "../../shared/domain";
import { ValeDeInsumosCard } from "../components/ValeDeInsumosCard";
import { useCampanaSocket } from "../hooks/useCampanaSocket";

const PRESENTER_PIN_STORAGE_KEY = "surko.presenterPin.v1";

type CockpitTab = "escenario" | "tiempo";

export function ProductorControlPage() {
  const {
    snapshot,
    connectionStatus,
    verifyPin,
    adoptSurco,
    triggerHito,
    setDay,
    toggleWeatherStress,
    resetRoom,
  } = useCampanaSocket(DEFAULT_ROOM_ID);

  const [verifiedPin, setVerifiedPin] = useState<string | null>(() =>
    typeof window !== "undefined"
      ? window.sessionStorage.getItem(PRESENTER_PIN_STORAGE_KEY)
      : null,
  );
  const [activeTab, setActiveTab] = useState<CockpitTab>("escenario");
  const [batchIdx, setBatchIdx] = useState(0);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handlePinSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPinError(null);
    setBusyAction("pin");
    try {
      const clean = pinInput.trim();
      await verifyPin(clean);
      window.sessionStorage.setItem(PRESENTER_PIN_STORAGE_KEY, clean);
      setVerifiedPin(clean);
      setPinInput("");
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "PIN inválido.");
    } finally {
      setBusyAction(null);
    }
  };

  const runAction = async (label: string, fn: (pin: string) => Promise<unknown>) => {
    if (!verifiedPin) {
      return;
    }
    setActionError(null);
    setFeedback(null);
    setBusyAction(label);
    try {
      await fn(verifiedPin);
      setFeedback(label);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error ejecutando acción.";
      setActionError(message);
      if (message.toLowerCase().includes("pin")) {
        window.sessionStorage.removeItem(PRESENTER_PIN_STORAGE_KEY);
        setVerifiedPin(null);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleStageB2BBatch = async () => {
    const preset = STAGE_B2B_BATCH_PRESETS[batchIdx % STAGE_B2B_BATCH_PRESETS.length]!;
    setBatchIdx((i) => i + 1);
    await runAction(
      `Lote B2B +${preset.quantity} Surcos (${preset.padrinoName}) enviado al 3D`,
      async () => adoptSurco(preset),
    );
  };

  return (
    <div className="min-h-screen bg-[#151913] text-[#f8f4ea]">
      {/* Slim Stage Header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#151913]/95 px-4 py-2.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-[#151913]">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold leading-none">
                Control Productor
              </div>
              <div className="mt-0.5 text-[11px] text-[#dfd4bd]/75">
                {CAMPANA_METADATA.productorName} · Escenario
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {snapshot ? (
              <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[11px] font-bold">
                <Users className="h-3 w-3 text-amber-300" />
                {snapshot.connectedClients}
              </span>
            ) : null}
            <Radio
              className={`h-4 w-4 ${
                connectionStatus === "open"
                  ? "animate-pulse text-[#52b788]"
                  : "text-amber-400"
              }`}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-3 px-4 py-3.5">
        {!verifiedPin ? (
          <div className="rounded-2xl border border-amber-400/40 bg-[#1d231a] p-6">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="font-display mt-3 text-center text-lg font-bold">
              Acceso Productor en Vivo
            </h1>
            <p className="mt-1 text-center text-xs text-[#dfd4bd]/80">
              Ingresa el PIN de escenario para liberar Hitos, activar Estrés Hídrico o reiniciar la sala.
            </p>

            <form onSubmit={handlePinSubmit} className="mt-4 space-y-3">
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="PIN (4 dígitos)"
                className="w-full rounded-xl border border-white/15 bg-[#11150f] px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.35em] text-white focus:border-amber-400 focus:outline-none"
              />
              {pinError ? (
                <div className="rounded-xl border border-red-400/45 bg-red-950/70 px-3 py-2 text-center text-xs font-semibold text-red-200">
                  {pinError}
                </div>
              ) : null}
              <button
                type="submit"
                disabled={busyAction === "pin" || pinInput.trim().length === 0}
                className="w-full cursor-pointer rounded-xl bg-amber-500 py-3 text-sm font-bold text-[#151913] hover:bg-amber-400 disabled:opacity-50"
              >
                {busyAction === "pin" ? "Verificando..." : "Desbloquear Control"}
              </button>
            </form>
          </div>
        ) : !snapshot ? (
          <div className="rounded-2xl border border-white/10 bg-[#1d231a] p-8 text-center text-sm">
            Sincronizando estado de Campaña...
          </div>
        ) : (
          <>
            {/* Compact 3-KPI Summary Strip */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/10 bg-[#1d231a] px-3 py-2">
                <div className="text-[10px] font-medium text-[#dfd4bd]/75">Surcos</div>
                <div className="font-mono text-base font-bold text-[#52b788] tabular-nums">
                  {snapshot.economics.adoptedCount}/170
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#1d231a] px-3 py-2">
                <div className="text-[10px] font-medium text-[#dfd4bd]/75">Productor 70%</div>
                <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                  {formatPen(snapshot.economics.productorTotalPen)}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#1d231a] px-3 py-2">
                <div className="text-[10px] font-medium text-[#dfd4bd]/75">Liberado</div>
                <div className="font-mono text-sm font-bold text-[#f8f4ea] tabular-nums">
                  {formatPen(snapshot.economics.escrowReleasedPen)}
                </div>
              </div>
            </div>

            {/* Zero-Scroll 2-Tab Switcher */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#1d231a] p-1">
              <button
                type="button"
                onClick={() => setActiveTab("escenario")}
                className={`cursor-pointer rounded-lg py-1.5 text-xs font-bold transition ${
                  activeTab === "escenario"
                    ? "bg-[#2d6a4f] text-[#f8f4ea]"
                    : "text-[#dfd4bd]/80"
                }`}
              >
                Escenario (1 Toque)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tiempo")}
                className={`cursor-pointer rounded-lg py-1.5 text-xs font-bold transition ${
                  activeTab === "tiempo"
                    ? "bg-[#2d6a4f] text-[#f8f4ea]"
                    : "text-[#dfd4bd]/80"
                }`}
              >
                Tiempo, Vale QR y Reset
              </button>
            </div>

            {feedback ? (
              <div className="flex items-center gap-2 rounded-xl border border-[#52b788]/50 bg-[#1b4332]/70 px-3 py-2 text-xs font-semibold text-emerald-100">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#52b788]" />
                <span>{feedback}</span>
              </div>
            ) : null}

            {actionError ? (
              <div className="flex items-center gap-2 rounded-xl border border-red-400/45 bg-red-950/75 px-3 py-2 text-xs font-semibold text-red-100">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-300" />
                <span>{actionError}</span>
              </div>
            ) : null}

            {activeTab === "escenario" ? (
              <div className="space-y-2.5">
                {/* Declarative W3C WebMCP 1-Tap Hito Buttons */}
                <form
                  toolname="registrar_hito"
                  tooldescription="Registra un Hito verificado (1 Siembra, 2 Brotación, 3 Cosecha) para liberar fondos en custodia al Productor"
                  onSubmit={(e) => e.preventDefault()}
                  className="space-y-2"
                >
                  <input
                    type="hidden"
                    name="stage"
                    toolparamdescription="Etapa del Hito verificado: 1 (Siembra 40%), 2 (Brotación GPS 30%) o 3 (Cosecha 30%)"
                    value={snapshot.hitoStage}
                  />

                  {(
                    [
                      {
                        stage: 1 as const,
                        amount: snapshot.economics.hito1TotalPen,
                        detail: `Vale Insumos ${formatPen(snapshot.economics.hito1ValeInsumosPen)} + Jornales ${formatPen(snapshot.economics.hito1CashPen)}`,
                      },
                      {
                        stage: 2 as const,
                        amount: snapshot.economics.hito2TotalPen,
                        detail: `Foto GPS verificada (${CAMPANA_METADATA.gpsCoords}) · Día 65`,
                      },
                      {
                        stage: 3 as const,
                        amount: snapshot.economics.hito3TotalPen,
                        detail: "Camión consolidado llega a Puntos de Recojo · Día 120",
                      },
                    ] as const
                  ).map((item) => {
                    const reached = snapshot.hitoStage >= item.stage;
                    const def = HITO_DEFINITIONS[item.stage];
                    return (
                      <button
                        key={item.stage}
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          void runAction(`${def.title} liberado en vivo`, (pin) =>
                            triggerHito(item.stage, pin),
                          )
                        }
                        className={`w-full cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition active:scale-[0.99] ${
                          reached
                            ? "border-[#52b788] bg-[#1b4332]/75"
                            : "border-white/14 bg-[#1d231a] hover:border-[#52b788]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold">
                            {def.title} ({Math.round(def.trancheRatio * 100)} %)
                          </span>
                          <span className="font-mono text-sm font-bold text-[#52b788] tabular-nums">
                            {formatPen(item.amount)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#dfd4bd]/80">{item.detail}</p>
                      </button>
                    );
                  })}
                </form>

                {/* Estrés Hídrico Toggle */}
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    void runAction(
                      snapshot.weatherStress
                        ? "Estrés hídrico desactivado"
                        : "Estrés hídrico activo · Fondo 15 % cubriendo 5 Surcos (0 kg perdidos)",
                      (pin) => toggleWeatherStress(!snapshot.weatherStress, pin),
                    )
                  }
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
                    snapshot.weatherStress
                      ? "bg-[#3fa374] text-[#151913]"
                      : "bg-amber-500 text-[#151913] hover:bg-amber-400"
                  }`}
                >
                  {snapshot.weatherStress ? (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Desactivar Estrés Hídrico (Normalizar campo)
                    </>
                  ) : (
                    <>
                      <Droplets className="h-4 w-4" />
                      Simular Estrés Hídrico · Fondo 15 %
                    </>
                  )}
                </button>

                {/* 1-Tap B2B Stage Batch Trigger (crosses 20-Surco floor live!) */}
                <button
                  type="button"
                  disabled={busyAction !== null || snapshot.economics.openCount < 5}
                  onClick={() => void handleStageB2BBatch()}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/14 bg-[#1d231a] px-3.5 py-2.5 text-left text-xs font-bold text-[#f8f4ea] hover:border-amber-400/60 disabled:opacity-45"
                >
                  <span className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-amber-400" />
                    Simular Lote Restaurante B2B (+5 Surcos Ajo)
                  </span>
                  <span className="font-mono text-[11px] text-amber-300">
                    {snapshot.economics.adoptedCount < MIN_VIABLE_SURCOS
                      ? "Activa piso 20"
                      : "+S/ 275"}
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* 120-Day Scrubber */}
                <div className="rounded-xl border border-white/12 bg-[#1d231a] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Línea de Tiempo 3D</span>
                    <span className="font-mono text-amber-300 tabular-nums">
                      Día {snapshot.day} / {MAX_CAMPAIGN_DAYS}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={MAX_CAMPAIGN_DAYS}
                    value={snapshot.day}
                    onChange={(e) => {
                      const nextDay = Number.parseInt(e.target.value, 10);
                      void runAction(`Campaña en Día ${nextDay}`, (pin) =>
                        setDay(nextDay, pin),
                      );
                    }}
                    className="surko-range w-full"
                  />
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 15, 65, 120] as const).map((presetDay) => (
                      <button
                        key={presetDay}
                        type="button"
                        onClick={() =>
                          void runAction(`Día ${presetDay} sincronizado`, (pin) =>
                            setDay(presetDay, pin),
                          )
                        }
                        className={`cursor-pointer rounded-lg py-1.5 font-mono text-xs font-bold ${
                          snapshot.day === presetDay
                            ? "bg-[#52b788] text-[#151913]"
                            : "bg-white/10 text-[#f8f4ea]"
                        }`}
                      >
                        D{presetDay}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Digital Vale de Insumos QR */}
                <ValeDeInsumosCard
                  valeAmountPen={snapshot.economics.hito1ValeInsumosPen}
                  cashJornalesPen={snapshot.economics.hito1CashPen}
                  hitoStage={snapshot.hitoStage}
                  compact
                />

                {/* GPS Proof Line */}
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1d231a] px-3 py-2 text-[11px] text-[#dfd4bd]">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                    GPS Verificado: <strong className="font-mono">{CAMPANA_METADATA.gpsCoords}</strong>
                  </span>
                  <span className="text-[#52b788] font-semibold">
                    {snapshot.hitoStage >= 2 ? "Validado" : "Pendiente H2"}
                  </span>
                </div>

                {/* 2-Step Reset Demo */}
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-400/40 bg-red-950/45 py-2.5 text-xs font-bold text-red-200 hover:bg-red-950/75"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reiniciar Campaña Demo (volver a 18 Surcos iniciales)
                  </button>
                ) : (
                  <div className="space-y-2 rounded-xl border border-red-400/50 bg-red-950/60 p-3">
                    <p className="text-center text-xs font-bold text-red-100">
                      ¿Confirmar reinicio total en SQLite?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="cursor-pointer rounded-lg bg-white/12 py-2 text-xs font-bold"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => {
                          setConfirmReset(false);
                          void runAction("Campaña reiniciada a 18 Surcos", (pin) =>
                            resetRoom(pin),
                          );
                        }}
                        className="cursor-pointer rounded-lg bg-red-600 py-2 text-xs font-bold text-white"
                      >
                        Sí, reiniciar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-center pt-1">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#dfd4bd]/80 hover:text-amber-300"
              >
                <Sprout className="h-4 w-4" />
                Volver al Proyector 3D
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
