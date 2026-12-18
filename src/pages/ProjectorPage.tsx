import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link } from "wouter";
import {
  AlertTriangle,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  QrCode,
  Radio,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sprout,
  TrendingUp,
  Unlock,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  CAMERA_PRESETS,
  CAMPANA_METADATA,
  DEFAULT_PUNTO_RECOJO_ID,
  DEFAULT_ROOM_ID,
  WEBMCP_AUTOFILL_STEP_MS,
  type CameraPresetId,
} from "../../shared/config";
import {
  CROP_CATALOG,
  HITO_DEFINITIONS,
  MAX_CAMPAIGN_DAYS,
  MIN_VIABLE_SURCOS,
  type SurcoRecord,
} from "../../shared/domain";
import {
  AdoptSurcoForm,
  type AdoptAutofillField,
  type AdoptFormValues,
} from "../components/AdoptSurcoForm";
import { CustodiaLogisticaPanel } from "../components/CustodiaLogisticaPanel";
import { QrStageModal } from "../components/QrStageOverlay";
import { ScaleSimulatorPanel } from "../components/ScaleSimulatorPanel";
import { SelloDeOrigenCard } from "../components/SelloDeOrigenCard";
import { ValleFieldCanvas } from "../components/three/ValleFieldCanvas";
import { VoiceWebMcpBar } from "../components/VoiceWebMcpBar";
import { useCampanaSocket, type AdoptSurcoInput } from "../hooks/useCampanaSocket";
import { useLocalSandbox } from "../hooks/useLocalSandbox";
import { useVoiceCommand } from "../hooks/useVoiceCommand";
import {
  useWebMcpTools,
  type AdoptFormAutofillArgs,
} from "../hooks/useWebMcpTools";

const PRESENTER_PIN_STORAGE_KEY = "surko.presenterPin.v1";

type DockTab = "adoptar" | "economia" | "custodia" | "sello";

interface GuidedStep {
  readonly id: number;
  readonly title: string;
  readonly summary: string;
  readonly tab: DockTab;
  readonly preset: CameraPresetId;
}

const GUIDED_TOUR_STEPS: readonly GuidedStep[] = [
  {
    id: 1,
    title: "1. Preventa y piso mínimo",
    summary:
      "La parcela abre en 18/20 Surcos. Adopta 2 Surcos para activar la Campaña y ver caer las banderas 3D.",
    tab: "adoptar",
    preset: "parcela",
  },
  {
    id: 2,
    title: "2. Hito 1 y Vale de Insumos",
    summary:
      "Libera 40 % al sembrar: 60 % va en Vale QR a Agroveterinaria San Isidro y 40 % en jornales. Cero desvío.",
    tab: "custodia",
    preset: "parcela",
  },
  {
    id: 3,
    title: "3. Estrés Hídrico y Fondo 15 %",
    summary:
      "Los 30 Surcos del Fondo de Respaldo junto a la Acequia Madre compensan 5 Surcos afectados: 0 kg perdidos.",
    tab: "custodia",
    preset: "reserva",
  },
  {
    id: 4,
    title: "4. Cosecha, Camión y Escala",
    summary:
      "Día 120: el camión consolidado (~S/ 0.30/kg) entrega en Puntos de Recojo y liquida el 30 % final.",
    tab: "economia",
    preset: "logistica",
  },
];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function ProjectorPage() {
  const {
    snapshot: liveSnapshot,
    connectionStatus,
    lastError,
    freshAdoptionCodes: liveFreshCodes,
    latestAdoption: liveLatestAdoption,
    dismissLatestAdoption: dismissLiveAdoption,
    adoptSurco: adoptLiveSurco,
    verifyPin,
    triggerHito: triggerLiveHito,
    setDay: setLiveDay,
    toggleWeatherStress: toggleLiveWeatherStress,
  } = useCampanaSocket(DEFAULT_ROOM_ID);

  const sandbox = useLocalSandbox(liveSnapshot);
  const snapshot = sandbox.activeSnapshot;
  const isExplore = sandbox.mode === "explore";
  const freshAdoptionCodes = isExplore ? sandbox.localFreshCodes : liveFreshCodes;
  const latestAdoption = isExplore ? sandbox.localLatestAdoption : liveLatestAdoption;
  const dismissLatestAdoption = isExplore
    ? sandbox.dismissLocalAdoption
    : dismissLiveAdoption;

  const [activeTab, setActiveTab] = useState<DockTab>("adoptar");
  const [dockOpen, setDockOpen] = useState(true);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>("parcela");
  const [cameraPresetNonce, setCameraPresetNonce] = useState(0);
  const [focusSurcoNonce, setFocusSurcoNonce] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [guidedStepIndex, setGuidedStepIndex] = useState<number | null>(null);

  const [hoveredSurco, setHoveredSurco] = useState<SurcoRecord | null>(null);
  const [selectedSurcoCode, setSelectedSurcoCode] = useState<string | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }
    return new URLSearchParams(window.location.search).get("surco");
  });

  const [formValues, setFormValues] = useState<AdoptFormValues>({
    padrinoName: "",
    padrinoType: "B2B",
    crop: "AJO",
    quantity: 2,
    puntoRecojoId: DEFAULT_PUNTO_RECOJO_ID,
  });
  const [autofillField, setAutofillField] = useState<AdoptAutofillField>(null);

  const [presenterPin, setPresenterPin] = useState<string | null>(() =>
    typeof window !== "undefined"
      ? window.sessionStorage.getItem(PRESENTER_PIN_STORAGE_KEY)
      : null,
  );
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinChecking, setPinChecking] = useState(false);
  const [controlNotice, setControlNotice] = useState<string | null>(null);

  // If URL arrived with ?surco=S-002, switch to Sello tab & focus once snapshot lands
  const initialFocusAppliedRef = useRef(false);
  useEffect(() => {
    if (snapshot && selectedSurcoCode && !initialFocusAppliedRef.current) {
      initialFocusAppliedRef.current = true;
      setActiveTab("sello");
      setFocusSurcoNonce((n) => n + 1);
    }
  }, [selectedSurcoCode, snapshot]);

  // Auto-dismiss celebratory adoption toast after 5s
  useEffect(() => {
    if (!latestAdoption) {
      return;
    }
    const timer = window.setTimeout(dismissLatestAdoption, 5200);
    return () => window.clearTimeout(timer);
  }, [dismissLatestAdoption, latestAdoption]);

  const focusCameraPreset = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraPresetNonce((n) => n + 1);
  }, []);

  // Unified mutation dispatchers (Live DO vs Local Exploration Sandbox)
  const executeSetDay = useCallback(
    async (nextDay: number) => {
      setControlNotice(null);
      if (sandbox.mode === "explore") {
        return sandbox.setLocalDay(nextDay);
      }
      if (!presenterPin) {
        setControlNotice(
          "Cambia a 'Explorar Local' para probar libremente sin alterar la sala en vivo, o ingresa el PIN.",
        );
        throw new Error("PIN requerido en modo En Vivo.");
      }
      return setLiveDay(nextDay, presenterPin);
    },
    [presenterPin, sandbox, setLiveDay],
  );

  const executeTriggerHito = useCallback(
    async (stage: 1 | 2 | 3) => {
      setControlNotice(null);
      if (sandbox.mode === "explore") {
        return sandbox.triggerLocalHito(stage);
      }
      if (!presenterPin) {
        setControlNotice(
          "Activa 'Explorar Local' para simular Hitos en tu pantalla, o desbloquea el PIN de escenario.",
        );
        throw new Error("PIN requerido en modo En Vivo.");
      }
      return triggerLiveHito(stage, presenterPin);
    },
    [presenterPin, sandbox, triggerLiveHito],
  );

  const executeToggleWeatherStress = useCallback(
    async (active: boolean) => {
      setControlNotice(null);
      if (sandbox.mode === "explore") {
        const next = sandbox.toggleLocalWeatherStress(active);
        if (active) focusCameraPreset("reserva");
        return next;
      }
      if (!presenterPin) {
        setControlNotice(
          "Activa 'Explorar Local' para simular Estrés Hídrico localmente, o desbloquea el PIN.",
        );
        throw new Error("PIN requerido en modo En Vivo.");
      }
      const next = await toggleLiveWeatherStress(active, presenterPin);
      if (active) focusCameraPreset("reserva");
      return next;
    },
    [focusCameraPreset, presenterPin, sandbox, toggleLiveWeatherStress],
  );

  const executeAdopt = useCallback(
    async (input: AdoptSurcoInput) => {
      if (sandbox.mode === "explore") {
        return sandbox.adoptLocalSurco(input);
      }
      return adoptLiveSurco(input);
    },
    [adoptLiveSurco, sandbox],
  );

  // Auto-play smooth 0 -> 120 crop growth timelapse (enters Local Exploration if live isn't unlocked)
  const snapshotDayRef = useRef(0);
  snapshotDayRef.current = snapshot?.day ?? 0;

  useEffect(() => {
    if (!isAutoPlaying) {
      return;
    }
    const interval = window.setInterval(() => {
      const nextDay =
        snapshotDayRef.current >= MAX_CAMPAIGN_DAYS ? 0 : snapshotDayRef.current + 3;
      if (sandbox.mode === "explore") {
        sandbox.setLocalDay(nextDay);
      } else if (presenterPin) {
        void setLiveDay(nextDay, presenterPin);
      } else {
        setIsAutoPlaying(false);
      }
    }, 220);
    return () => window.clearInterval(interval);
  }, [isAutoPlaying, presenterPin, sandbox, setLiveDay]);

  const handleToggleAutoPlay = () => {
    if (isAutoPlaying) {
      setIsAutoPlaying(false);
      return;
    }
    if (sandbox.mode === "live" && !presenterPin) {
      sandbox.enterExploreMode();
    }
    setIsAutoPlaying(true);
  };

  // WebMCP animated form autofill + submit
  const executeAdoptRef = useRef(executeAdopt);
  executeAdoptRef.current = executeAdopt;

  const handleAutofillAndAdopt = useCallback(async (args: AdoptFormAutofillArgs) => {
    setActiveTab("adoptar");
    setDockOpen(true);

    setAutofillField("padrinoName");
    setFormValues((prev) => ({ ...prev, padrinoName: args.padrinoName }));
    await delay(WEBMCP_AUTOFILL_STEP_MS);

    setAutofillField("padrinoType");
    setFormValues((prev) => ({ ...prev, padrinoType: args.padrinoType }));
    await delay(WEBMCP_AUTOFILL_STEP_MS);

    setAutofillField("crop");
    setFormValues((prev) => ({ ...prev, crop: args.crop }));
    await delay(WEBMCP_AUTOFILL_STEP_MS);

    setAutofillField("quantity");
    setFormValues((prev) => ({ ...prev, quantity: args.quantity }));
    await delay(WEBMCP_AUTOFILL_STEP_MS);

    if (args.puntoRecojoId) {
      setAutofillField("puntoRecojoId");
      setFormValues((prev) => ({
        ...prev,
        puntoRecojoId: args.puntoRecojoId ?? prev.puntoRecojoId,
      }));
      await delay(WEBMCP_AUTOFILL_STEP_MS);
    }

    setAutofillField(null);

    const result = await executeAdoptRef.current({
      padrinoName: args.padrinoName,
      padrinoType: args.padrinoType,
      crop: args.crop,
      quantity: args.quantity,
      puntoRecojoId: args.puntoRecojoId,
    });

    setFormValues((prev) => ({
      ...prev,
      padrinoName: "",
      quantity: 1,
    }));

    return {
      adoptedCodes: result.adoptedCodes,
      gmvPen: result.state.economics.gmvPen,
      productorTotalPen: result.state.economics.productorTotalPen,
    };
  }, []);

  const webMcp = useWebMcpTools({
    mode: sandbox.mode,
    snapshot,
    presenterPin,
    onAutofillAndAdopt: handleAutofillAndAdopt,
    onTriggerHito: executeTriggerHito,
    onSetDay: executeSetDay,
    onToggleWeatherStress: executeToggleWeatherStress,
    onFocusCamera: focusCameraPreset,
    onInspectEconomics: () => {
      setActiveTab("economia");
      setDockOpen(true);
    },
    onInspectCustodia: () => {
      setActiveTab("custodia");
      setDockOpen(true);
    },
  });

  const voice = useVoiceCommand({
    onToolCall: webMcp.executeTool,
  });

  const selectedSurco = useMemo<SurcoRecord | null>(() => {
    if (!snapshot || !selectedSurcoCode) {
      return null;
    }
    return snapshot.surcos.find((s) => s.code === selectedSurcoCode) ?? null;
  }, [selectedSurcoCode, snapshot]);

  const handleSelectSurco = useCallback((surco: SurcoRecord) => {
    setSelectedSurcoCode((prev) => {
      const next = prev === surco.code ? null : surco.code;
      if (next !== null) {
        if (surco.status === "OPEN") {
          setFormValues((fv) => ({
            ...fv,
            crop: surco.zoneCrop,
            padrinoType: CROP_CATALOG[surco.zoneCrop].recommendedPadrinoType,
          }));
          setActiveTab("adoptar");
        } else {
          setActiveTab("sello");
        }
        setDockOpen(true);
      }
      return next;
    });
  }, []);

  const handlePinUnlock = async (event: FormEvent) => {
    event.preventDefault();
    setPinError(null);
    setPinChecking(true);
    try {
      const cleanPin = pinInput.trim();
      await verifyPin(cleanPin);
      window.sessionStorage.setItem(PRESENTER_PIN_STORAGE_KEY, cleanPin);
      setPresenterPin(cleanPin);
      setPinDialogOpen(false);
      setPinInput("");
      setControlNotice(null);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "PIN inválido.");
    } finally {
      setPinChecking(false);
    }
  };

  // Interactive 4-Step Guided Tour (activates Local Exploration automatically if needed)
  const runGuidedStep = useCallback(
    (stepIdx: number) => {
      const step = GUIDED_TOUR_STEPS[stepIdx];
      if (!step) {
        setGuidedStepIndex(null);
        return;
      }
      setGuidedStepIndex(stepIdx);
      setActiveTab(step.tab);
      setDockOpen(true);
      focusCameraPreset(step.preset);

      if (sandbox.mode === "live" && !presenterPin) {
        sandbox.enterExploreMode();
      }

      // Apply stage visual cue directly in local exploration (or unlocked live)
      window.setTimeout(() => {
        if (step.id === 2) {
          void executeTriggerHito(1).catch(() => {});
        } else if (step.id === 3) {
          void executeTriggerHito(2).catch(() => {});
          void executeToggleWeatherStress(true).catch(() => {});
        } else if (step.id === 4) {
          void executeToggleWeatherStress(false).catch(() => {});
          void executeTriggerHito(3).catch(() => {});
        }
      }, 60);
    },
    [
      executeToggleWeatherStress,
      executeTriggerHito,
      focusCameraPreset,
      presenterPin,
      sandbox,
    ],
  );

  const handleFormAdoptSubmit = async (input: AdoptSurcoInput) => {
    const preferred =
      selectedSurco && selectedSurco.status === "OPEN" ? selectedSurco.code : undefined;
    const res = await executeAdopt({
      ...input,
      preferredSurcoCode: input.preferredSurcoCode ?? preferred,
    });
    setFormValues((prev) => ({ ...prev, padrinoName: "", quantity: 1 }));
    if (res.adoptedCodes[0]) {
      setSelectedSurcoCode(res.adoptedCodes[0]);
      setFocusSurcoNonce((n) => n + 1);
    }
  };

  const hitoDef = snapshot ? HITO_DEFINITIONS[snapshot.hitoStage] : HITO_DEFINITIONS[0];
  const viableProgress = snapshot
    ? Math.min(100, Math.round((snapshot.economics.adoptedCount / MIN_VIABLE_SURCOS) * 100))
    : 0;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#151913] text-[#f8f4ea]">
      {/* Full-Bleed Sunlit 3D Valle de Tambo Panorama */}
      <div className="absolute inset-0">
        {snapshot ? (
          <ValleFieldCanvas
            surcos={snapshot.surcos}
            day={snapshot.day}
            hitoStage={snapshot.hitoStage}
            weatherStress={snapshot.weatherStress}
            selectedSurcoCode={selectedSurcoCode}
            freshAdoptionCodes={freshAdoptionCodes}
            cameraPreset={cameraPreset}
            cameraPresetNonce={cameraPresetNonce}
            focusSurcoCode={selectedSurcoCode}
            focusSurcoNonce={focusSurcoNonce}
            showLabels={showLabels}
            onHoverSurco={setHoveredSurco}
            onSelectSurco={handleSelectSurco}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#151913]">
            <Sprout className="h-10 w-10 animate-pulse text-[#52b788]" />
            <p className="text-sm font-semibold text-[#f8f4ea]/85">
              Sincronizando Valle de Tambo 3D (200 Surcos)...
            </p>
            {lastError ? (
              <p className="rounded-xl border border-red-400/45 bg-red-950/75 px-4 py-2 text-xs text-red-100">
                {lastError}
              </p>
            ) : null}
          </div>
        )}
      </div>

      {/* Slim Single-Row Top Bar (~52px) */}
      <header className="pointer-events-none absolute top-2.5 right-3 left-3 z-20 flex items-center justify-between gap-2">
        {/* Brand Identity + Live Presence */}
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-white/14 bg-[#151913]/90 px-3 py-1.5 backdrop-blur-md">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2d6a4f] text-amber-200">
            <Sprout className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-extrabold tracking-tight text-[#f8f4ea]">
                SURKO
              </span>
              <span className="hidden text-[11px] font-medium text-[#dfd4bd] sm:inline">
                Cocachacra · 200 Surcos (¼ de 0.5 ha)
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-[#dfd4bd]/80">
              <span className="inline-flex items-center gap-1">
                <Radio
                  className={`h-3 w-3 ${
                    connectionStatus === "open"
                      ? "animate-pulse text-[#52b788]"
                      : "text-amber-400"
                  }`}
                />
                {connectionStatus === "open" ? "Sincronizado" : "Reconectando"}
              </span>
              {snapshot ? (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Users className="h-3 w-3 text-amber-300" />
                    {snapshot.connectedClients}
                  </span>
                  <span>·</span>
                  <span className="font-medium text-[#52b788]">{hitoDef.title}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Center Dual-Mode Segmented Control: En Vivo (Sala) vs. Explorar Local */}
        <div className="pointer-events-auto hidden items-center gap-1 rounded-2xl border border-white/14 bg-[#151913]/90 p-1 backdrop-blur-md md:flex">
          <button
            type="button"
            onClick={() => {
              setIsAutoPlaying(false);
              setGuidedStepIndex(null);
              sandbox.exitExploreMode();
            }}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              !isExplore
                ? "bg-[#2d6a4f] text-[#f8f4ea]"
                : "text-[#dfd4bd]/80 hover:text-[#f8f4ea]"
            }`}
          >
            En Vivo (Sala)
          </button>
          <button
            type="button"
            disabled={!liveSnapshot}
            onClick={() => {
              setControlNotice(null);
              sandbox.enterExploreMode();
            }}
            className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              isExplore
                ? "bg-amber-500 text-[#151913]"
                : "text-[#dfd4bd]/80 hover:text-[#f8f4ea]"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Explorar Local
          </button>
        </div>

        {/* Right Role Switcher & Stage Actions (Plain Language) */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {snapshot ? (
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-[#151913] transition hover:bg-amber-400"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">QR Sala</span>
            </button>
          ) : null}

          <Link
            href="/unirse"
            className="hidden items-center gap-1.5 rounded-xl border border-white/14 bg-[#151913]/90 px-2.5 py-1.5 text-xs font-semibold text-[#f8f4ea] backdrop-blur-md transition hover:border-[#52b788] sm:flex"
          >
            <Smartphone className="h-3.5 w-3.5 text-[#52b788]" />
            <span>Soy Padrino</span>
          </Link>

          <Link
            href="/productor"
            className="hidden items-center gap-1.5 rounded-xl border border-white/14 bg-[#151913]/90 px-2.5 py-1.5 text-xs font-semibold text-amber-200 backdrop-blur-md transition hover:border-amber-400 sm:flex"
          >
            <KeyRound className="h-3.5 w-3.5 text-amber-400" />
            <span>Soy Productor</span>
          </Link>

          {!isExplore ? (
            <button
              type="button"
              onClick={() => {
                if (presenterPin) {
                  window.sessionStorage.removeItem(PRESENTER_PIN_STORAGE_KEY);
                  setPresenterPin(null);
                } else {
                  setPinDialogOpen((prev) => !prev);
                }
              }}
              aria-label={presenterPin ? "Cerrar sesión PIN" : "Ingresar PIN de escenario"}
              className={`flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold backdrop-blur-md transition ${
                presenterPin
                  ? "border-[#52b788] bg-[#1b4332]/90 text-emerald-100"
                  : "border-white/14 bg-[#151913]/90 text-[#dfd4bd] hover:text-[#f8f4ea]"
              }`}
            >
              {presenterPin ? (
                <Unlock className="h-3.5 w-3.5 text-[#52b788]" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-amber-300" />
              )}
              <span className="hidden xl:inline">{presenterPin ? "PIN OK" : "PIN"}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setDockOpen((prev) => !prev)}
            aria-label={dockOpen ? "Ocultar panel lateral" : "Abrir panel lateral"}
            className="flex cursor-pointer items-center gap-1 rounded-xl border border-white/14 bg-[#151913]/90 px-2.5 py-1.5 text-xs font-semibold text-[#f8f4ea] backdrop-blur-md hover:border-[#52b788]"
          >
            {dockOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Local Exploration Sandbox Ribbon (explicit, honest state indicator) */}
      {isExplore ? (
        <div className="pointer-events-auto absolute top-16 left-3 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/55 bg-[#151913]/92 px-3 py-1.5 text-xs text-amber-100 backdrop-blur-md">
          <Compass className="h-3.5 w-3.5 text-amber-400" />
          <span>
            <strong>Modo Exploración Local</strong> · Prueba días, Hitos y Estrés Hídrico sin alterar la sala.
          </span>
          <button
            type="button"
            onClick={() => {
              setIsAutoPlaying(false);
              setGuidedStepIndex(null);
              sandbox.exitExploreMode();
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/12 px-2 py-0.5 text-[11px] font-bold text-[#f8f4ea] hover:bg-white/20"
          >
            <RotateCcw className="h-3 w-3" />
            Volver a Sala
          </button>
        </div>
      ) : null}

      {/* Active Guided Tour Step Banner */}
      {guidedStepIndex !== null && GUIDED_TOUR_STEPS[guidedStepIndex] ? (
        <div className="pointer-events-auto absolute bottom-20 left-3 z-20 max-w-sm rounded-2xl border border-[#52b788]/60 bg-[#151913]/94 p-3.5 text-[#f8f4ea] backdrop-blur-md">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#52b788]">
              {GUIDED_TOUR_STEPS[guidedStepIndex]!.title}
            </h3>
            <button
              type="button"
              onClick={() => setGuidedStepIndex(null)}
              aria-label="Cerrar recorrido guiado"
              className="cursor-pointer text-[#dfd4bd]/70 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#dfd4bd]">
            {GUIDED_TOUR_STEPS[guidedStepIndex]!.summary}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#dfd4bd]/70">
              Paso {guidedStepIndex + 1} de {GUIDED_TOUR_STEPS.length}
            </span>
            <div className="flex items-center gap-1.5">
              {guidedStepIndex > 0 ? (
                <button
                  type="button"
                  onClick={() => runGuidedStep(guidedStepIndex - 1)}
                  className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20"
                >
                  Anterior
                </button>
              ) : null}
              {guidedStepIndex < GUIDED_TOUR_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => runGuidedStep(guidedStepIndex + 1)}
                  className="cursor-pointer rounded-lg bg-[#2d6a4f] px-3 py-1 text-xs font-bold text-white hover:bg-[#3fa374]"
                >
                  Siguiente
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setGuidedStepIndex(null)}
                  className="cursor-pointer rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-[#151913]"
                >
                  Finalizar
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Optional Inline Presenter PIN Popover */}
      {pinDialogOpen ? (
        <div className="absolute top-16 right-3 z-40 w-72 rounded-2xl border border-amber-400/50 bg-[#151913]/96 p-4 backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-amber-200">
              PIN de Control en Vivo
            </h3>
            <button
              type="button"
              onClick={() => setPinDialogOpen(false)}
              className="cursor-pointer text-[#dfd4bd]/70 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mb-3 text-xs text-[#dfd4bd]/80">
            Para probar sin PIN ni alterar la sala, usa <strong>Explorar Local</strong> arriba.
          </p>
          <form onSubmit={handlePinUnlock} className="space-y-2">
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN de Productor"
              className="w-full rounded-xl border border-white/15 bg-[#11150f] px-3 py-2 font-mono text-sm tracking-widest text-white focus:border-amber-400 focus:outline-none"
            />
            {pinError ? (
              <p className="text-xs font-medium text-red-300">{pinError}</p>
            ) : null}
            <button
              type="submit"
              disabled={pinChecking || pinInput.trim().length === 0}
              className="w-full cursor-pointer rounded-xl bg-amber-500 py-2 text-xs font-bold text-[#151913] hover:bg-amber-400 disabled:opacity-50"
            >
              {pinChecking ? "Verificando..." : "Desbloquear Sala en Vivo"}
            </button>
          </form>
        </div>
      ) : null}

      {/* Celebratory Live Adoption Toast */}
      {latestAdoption ? (
        <div className="pointer-events-auto absolute top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-amber-400 bg-[#151913]/95 px-4 py-2.5 backdrop-blur-md">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
            <Sprout className="h-4 w-4" />
          </span>
          <div>
            <div className="text-[11px] font-bold text-amber-300">
              {latestAdoption.isLocalSandbox
                ? "Adopción en Simulación Local"
                : snapshot?.economics.adoptedCount === MIN_VIABLE_SURCOS
                  ? "¡Piso de 20 Surcos alcanzado · Campaña Activada!"
                  : `Nuevo Padrino en Vivo (${latestAdoption.padrinoType})`}
            </div>
            <div className="text-xs font-bold text-[#f8f4ea]">
              {latestAdoption.padrinoName} adoptó{" "}
              <span className="font-mono text-[#52b788]">
                {latestAdoption.adoptedCodes.join(", ")}
              </span>{" "}
              ({CROP_CATALOG[latestAdoption.crop].shortLabel})
            </div>
          </div>
          <button
            type="button"
            onClick={dismissLatestAdoption}
            aria-label="Cerrar notificación"
            className="cursor-pointer rounded-full p-1 text-[#dfd4bd]/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Subtle Bottom-Left Hover Inspector & Sector Legend (never blocks 3D field) */}
      <div className="pointer-events-none absolute bottom-20 left-3 z-10 hidden flex-col items-start gap-2 sm:flex">
        {hoveredSurco && guidedStepIndex === null ? (
          <div className="rounded-xl border border-white/15 bg-[#151913]/92 px-3 py-1.5 text-xs text-[#f8f4ea] backdrop-blur-md">
            <span className="font-mono font-bold text-amber-300">{hoveredSurco.code}</span>
            <span className="mx-1.5 text-white/30">·</span>
            {hoveredSurco.kind === "RESERVE" ? (
              <span className="text-emerald-200">
                Fondo de Respaldo 15 % ({hoveredSurco.guaranteedKg} kg)
              </span>
            ) : hoveredSurco.status === "ADOPTED" ? (
              <span>
                <strong>{hoveredSurco.padrinoName}</strong> (
                {CROP_CATALOG[hoveredSurco.crop ?? hoveredSurco.zoneCrop].shortLabel})
              </span>
            ) : (
              <span className="text-[#dfd4bd]">
                Libre · {CROP_CATALOG[hoveredSurco.zoneCrop].sectorLabel} · S/{" "}
                {CROP_CATALOG[hoveredSurco.zoneCrop].pricePen}
              </span>
            )}
          </div>
        ) : null}

        {guidedStepIndex === null ? (
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/12 bg-[#151913]/82 px-3 py-1.5 text-[11px] text-[#dfd4bd] backdrop-blur-md">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#2b6b43]" />
              Fondo 15 % (30)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#d97706]" />
              Ajo B2B (80)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0891b2]" />
              Arroz Pozas (50)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#c85a28]" />
              Mixta (40)
            </span>
          </div>
        ) : null}
      </div>

      {/* Zero-Scroll 4-Tab Right Workbench Dock */}
      {snapshot && dockOpen ? (
        <aside className="pointer-events-auto absolute top-16 right-3 bottom-19 z-20 flex w-[calc(100vw-24px)] max-w-[376px] flex-col rounded-2xl border border-white/14 bg-[#151913]/93 backdrop-blur-xl">
          {/* 4-Tab Bar */}
          <nav
            aria-label="Secciones de la Campaña"
            className="grid shrink-0 grid-cols-4 gap-1 border-b border-white/10 p-1.5"
          >
            {(
              [
                { id: "adoptar", label: "Adoptar", icon: Sprout },
                { id: "economia", label: "Economía", icon: TrendingUp },
                { id: "custodia", label: "Custodia", icon: Wallet },
                { id: "sello", label: "Sello/QR", icon: ShieldCheck },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                    isActive
                      ? "bg-[#2d6a4f] text-[#f8f4ea]"
                      : "text-[#dfd4bd]/80 hover:bg-white/5 hover:text-[#f8f4ea]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Tab Body (designed to fit cleanly without scrolling at 720p+) */}
          <div className="surko-scroll flex-1 overflow-y-auto p-3.5">
            {activeTab === "adoptar" ? (
              <div className="space-y-3">
                {/* Minimum Viable Floor Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-[#f8f4ea]">
                      {snapshot.economics.minViableReached
                        ? "Campaña Activada"
                        : "Meta de activación"}
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                        snapshot.economics.minViableReached
                          ? "bg-emerald-500/20 text-emerald-200"
                          : "bg-amber-500/20 text-amber-200"
                      }`}
                    >
                      {snapshot.economics.adoptedCount}/{MIN_VIABLE_SURCOS} piso ·{" "}
                      {snapshot.economics.openCount} libres
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        snapshot.economics.minViableReached
                          ? "bg-[#52b788]"
                          : "bg-amber-400"
                      }`}
                      style={{ width: `${viableProgress}%` }}
                    />
                  </div>
                </div>

                <AdoptSurcoForm
                  values={formValues}
                  onChange={setFormValues}
                  preferredSurcoCode={
                    selectedSurco && selectedSurco.status === "OPEN"
                      ? selectedSurco.code
                      : undefined
                  }
                  openCount={snapshot.economics.openCount}
                  openByCrop={snapshot.economics.openByCrop}
                  autofillField={autofillField}
                  embedded
                  onSubmitAdopt={handleFormAdoptSubmit}
                />
              </div>
            ) : null}

            {activeTab === "economia" ? (
              <ScaleSimulatorPanel economics={snapshot.economics} />
            ) : null}

            {activeTab === "custodia" ? (
              <CustodiaLogisticaPanel
                economics={snapshot.economics}
                hitoStage={snapshot.hitoStage}
                weatherStress={snapshot.weatherStress}
                mode={sandbox.mode}
                canControlLive={presenterPin !== null}
                onTriggerHito={(stage) => void executeTriggerHito(stage).catch(() => {})}
                onToggleWeatherStress={(active) =>
                  void executeToggleWeatherStress(active).catch(() => {})
                }
                onFocusCamera={(preset) => focusCameraPreset(preset)}
              />
            ) : null}

            {activeTab === "sello" ? (
              <div className="space-y-3">
                {selectedSurco && selectedSurco.status === "ADOPTED" ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#dfd4bd]">
                        Surco seleccionado: <strong className="font-mono text-amber-300">{selectedSurco.code}</strong>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setFocusSurcoNonce((n) => n + 1)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-semibold hover:bg-white/20"
                        >
                          <Crosshair className="h-3 w-3" /> Enfocar
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedSurcoCode(null)}
                          className="cursor-pointer rounded-lg bg-white/8 p-1 text-[#dfd4bd] hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <SelloDeOrigenCard
                      surcos={[selectedSurco]}
                      day={snapshot.day}
                      hitoStage={snapshot.hitoStage}
                      hitoTimestamps={snapshot.hitoTimestamps}
                      weatherStress={snapshot.weatherStress}
                      compact
                    />
                  </div>
                ) : selectedSurco && selectedSurco.kind === "RESERVE" ? (
                  <div className="space-y-2 rounded-xl border border-emerald-400/35 bg-[#1b4332]/40 p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-emerald-200">
                        {selectedSurco.code} · Fondo de Respaldo (15 %)
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedSurcoCode(null)}
                        className="cursor-pointer text-[#dfd4bd]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="leading-relaxed text-[#f8f4ea]/90">
                      Este Surco no se vende: forma parte de los 30 Surcos de reserva junto a la Acequia Madre ({snapshot.economics.reserveCapacityKg} kg) que garantizan los kilos de cada Padrino ante estrés hídrico o plagas.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#f8f4ea]">
                        Recorrido Guiado (4 pasos)
                      </h3>
                      <p className="mt-0.5 text-xs text-[#dfd4bd]/80">
                        Explora todo el ciclo precosecha en 4 clics sin alterar la sala en vivo, o haz clic en cualquier bandera 3D para abrir su Sello de Origen.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      {GUIDED_TOUR_STEPS.map((step, idx) => (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => runGuidedStep(idx)}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                            guidedStepIndex === idx
                              ? "border-[#52b788] bg-[#1b4332]/70 text-[#f8f4ea]"
                              : "border-white/10 bg-[#11150f] text-[#dfd4bd] hover:border-[#52b788]/60 hover:text-[#f8f4ea]"
                          }`}
                        >
                          <span>{step.title}</span>
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                        </button>
                      ))}
                    </div>

                    <div className="border-t border-white/10 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setQrModalOpen(true)}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-[#151913] hover:bg-amber-400"
                      >
                        <QrCode className="h-4 w-4" />
                        Abrir QR Grande de Audiencia ({snapshot.economics.openCount} Surcos libres)
                      </button>
                      <p className="mt-1.5 text-center text-[11px] text-[#dfd4bd]/70">
                        {CAMPANA_METADATA.productorName} · {CAMPANA_METADATA.parcelName}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </aside>
      ) : null}

      {/* Inline Control Notice Toast */}
      {controlNotice ? (
        <div className="pointer-events-auto fixed bottom-19 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-xl border border-amber-400/50 bg-[#151913]/96 px-3.5 py-2 text-xs text-amber-100 backdrop-blur-md">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{controlNotice}</span>
          <button
            type="button"
            onClick={() => {
              setControlNotice(null);
              sandbox.enterExploreMode();
            }}
            className="shrink-0 cursor-pointer rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-[#151913]"
          >
            Explorar Local
          </button>
          <button
            type="button"
            onClick={() => setControlNotice(null)}
            className="cursor-pointer text-[#dfd4bd]/70 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Unified Compact Single-Row Bottom Bar (Camera Presets + Time-Machine + Voice/WebMCP) */}
      <footer className="pointer-events-auto absolute right-3 bottom-2.5 left-3 z-30 flex flex-wrap items-center gap-2 rounded-2xl border border-white/14 bg-[#151913]/93 px-3 py-2 backdrop-blur-xl">
        {/* Camera Preset Pills + Labels Toggle */}
        <div className="flex items-center gap-1">
          {(["valle", "parcela", "reserva", "logistica"] as const).map((presetId) => {
            const preset = CAMERA_PRESETS[presetId];
            return (
              <button
                key={presetId}
                type="button"
                title={preset.description}
                onClick={() => focusCameraPreset(presetId)}
                className={`cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                  cameraPreset === presetId
                    ? "bg-[#2d6a4f] text-[#f8f4ea]"
                    : "bg-white/7 text-[#dfd4bd] hover:bg-white/14 hover:text-[#f8f4ea]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowLabels((prev) => !prev)}
            title={showLabels ? "Ocultar etiquetas 3D" : "Mostrar etiquetas 3D"}
            aria-label={showLabels ? "Ocultar etiquetas 3D" : "Mostrar etiquetas 3D"}
            className="ml-0.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/7 text-[#dfd4bd] hover:bg-white/14 hover:text-[#f8f4ea]"
          >
            {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          </button>
        </div>

        <span className="hidden h-5 w-px bg-white/12 lg:block" />

        {/* Compact 120-Day Time-Machine + Auto-Grow Play Button */}
        {snapshot ? (
          <div className="flex min-w-[240px] flex-1 items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAutoPlay}
              aria-label={isAutoPlaying ? "Pausar crecimiento" : "Animar crecimiento 0 a 120 días"}
              title={isAutoPlaying ? "Pausar animación" : "Ver crecer el cultivo (Día 0 → 120)"}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#2d6a4f] text-[#f8f4ea] hover:bg-[#3fa374]"
            >
              {isAutoPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>

            <span className="shrink-0 font-mono text-xs font-bold text-amber-300 tabular-nums">
              D{snapshot.day}
            </span>

            <input
              type="range"
              min={0}
              max={MAX_CAMPAIGN_DAYS}
              value={snapshot.day}
              aria-label="Día de la Campaña"
              onChange={(e) => {
                setIsAutoPlaying(false);
                void executeSetDay(Number.parseInt(e.target.value, 10)).catch(() => {});
              }}
              className="surko-range min-w-[90px] flex-1 cursor-pointer"
            />

            <div className="hidden items-center gap-1 xl:flex">
              {(
                [
                  { day: 0, label: "D0" },
                  { day: 15, label: "H1" },
                  { day: 65, label: "H2" },
                  { day: 120, label: "H3" },
                ] as const
              ).map((notch) => (
                <button
                  key={notch.day}
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    void executeSetDay(notch.day).catch(() => {});
                  }}
                  className={`cursor-pointer rounded-md px-1.5 py-1 font-mono text-[10px] font-bold transition ${
                    snapshot.day === notch.day
                      ? "bg-[#52b788] text-[#151913]"
                      : "bg-white/7 text-[#dfd4bd] hover:bg-white/15"
                  }`}
                >
                  {notch.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <span className="hidden h-5 w-px bg-white/12 lg:block" />

        {/* Streamlined Voice IA & W3C WebMCP Bar */}
        <VoiceWebMcpBar
          voiceStatus={voice.status}
          audioLevel={voice.audioLevel}
          lastTranscript={voice.lastTranscript}
          lastReasoning={voice.lastReasoning}
          voiceError={voice.errorMessage}
          webMcpAvailability={webMcp.availability}
          toolCatalog={webMcp.toolCatalog}
          toolCallLog={webMcp.toolCallLog}
          onStartRecording={() => void voice.startRecording()}
          onStopRecording={voice.stopRecording}
          onSubmitTextCommand={voice.submitTextCommand}
          onClearError={voice.clearError}
          onExecuteInspectorTool={webMcp.executeTool}
        />
      </footer>

      {/* Scannable Stage QR Modal */}
      {snapshot ? (
        <QrStageModal
          open={qrModalOpen}
          connectedClients={snapshot.connectedClients}
          openSurcosCount={snapshot.economics.openCount}
          adoptedCount={snapshot.economics.adoptedCount}
          onClose={() => setQrModalOpen(false)}
        />
      ) : null}
    </div>
  );
}
