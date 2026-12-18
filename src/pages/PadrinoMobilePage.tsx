import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ChevronDown,
  ChevronUp,
  Grid2x2,
  Radio,
  ShieldCheck,
  Sprout,
  Waves,
} from "lucide-react";
import {
  CAMPANA_METADATA,
  DEFAULT_PUNTO_RECOJO_ID,
  DEFAULT_ROOM_ID,
} from "../../shared/config";
import {
  CROP_CATALOG,
  HITO_DEFINITIONS,
  MAX_CAMPAIGN_DAYS,
  type CropType,
  type SurcoRecord,
} from "../../shared/domain";
import {
  AdoptSurcoForm,
  type AdoptFormValues,
} from "../components/AdoptSurcoForm";
import { SelloDeOrigenCard } from "../components/SelloDeOrigenCard";
import { useCampanaSocket, type AdoptSurcoInput } from "../hooks/useCampanaSocket";

const MY_SURCOS_STORAGE_KEY = "surko.mySurcoCodes.v2";

function loadStoredSurcoCodes(): string[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(MY_SURCOS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

type MobileTab = "adoptar" | "sello";

export function PadrinoMobilePage() {
  const { snapshot, connectionStatus, lastError, adoptSurco } =
    useCampanaSocket(DEFAULT_ROOM_ID);

  const [myCodes, setMyCodes] = useState<string[]>(loadStoredSurcoCodes);
  const [activeTab, setActiveTab] = useState<MobileTab>("adoptar");
  const [selectedOpenCode, setSelectedOpenCode] = useState<string | undefined>(
    undefined,
  );
  const [sectorMapOpen, setSectorMapOpen] = useState(false);

  const [formValues, setFormValues] = useState<AdoptFormValues>({
    padrinoName: "",
    padrinoType: "B2C",
    crop: "MIXTA",
    quantity: 1,
    puntoRecojoId: DEFAULT_PUNTO_RECOJO_ID,
  });

  // Keep owned codes synchronized with live SQLite DO snapshot
  const myLiveSurcos = useMemo<SurcoRecord[]>(() => {
    if (!snapshot || myCodes.length === 0) {
      return [];
    }
    const byCode = new Map(snapshot.surcos.map((s) => [s.code, s]));
    const active: SurcoRecord[] = [];
    for (const code of myCodes) {
      const record = byCode.get(code);
      if (record && record.status === "ADOPTED") {
        active.push(record);
      }
    }
    return active;
  }, [myCodes, snapshot]);

  useEffect(() => {
    if (!snapshot) {
      return;
    }
    const validCodes = myLiveSurcos.map((s) => s.code);
    if (validCodes.length !== myCodes.length) {
      setMyCodes(validCodes);
      window.localStorage.setItem(MY_SURCOS_STORAGE_KEY, JSON.stringify(validCodes));
    }
  }, [myCodes.length, myLiveSurcos, snapshot]);

  // Sector-zoom tiles for the currently selected crop (8, 5, or 4 columns -> big tappable targets!)
  const sectorTiles = useMemo(() => {
    if (!snapshot) {
      return [];
    }
    return snapshot.surcos.filter(
      (s) => s.kind === "ADOPTABLE" && s.zoneCrop === formValues.crop,
    );
  }, [formValues.crop, snapshot]);

  const sectorGridColsClass: Record<CropType, string> = {
    AJO: "grid-cols-8",
    ARROZ: "grid-cols-5",
    MIXTA: "grid-cols-4",
  };

  const handleAdopt = async (input: AdoptSurcoInput) => {
    const result = await adoptSurco({
      ...input,
      preferredSurcoCode: selectedOpenCode,
    });
    const nextCodes = Array.from(new Set([...myCodes, ...result.adoptedCodes]));
    setMyCodes(nextCodes);
    window.localStorage.setItem(MY_SURCOS_STORAGE_KEY, JSON.stringify(nextCodes));
    setSelectedOpenCode(undefined);
    setSectorMapOpen(false);
    setActiveTab("sello");
    setFormValues((prev) => ({ ...prev, quantity: 1 }));
  };

  const hitoDef = snapshot ? HITO_DEFINITIONS[snapshot.hitoStage] : HITO_DEFINITIONS[0];
  const activeCropSpec = CROP_CATALOG[formValues.crop];

  return (
    <div className="min-h-screen bg-[#151913] text-[#f8f4ea]">
      {/* Compact Sticky Mobile Topbar */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#151913]/95 px-4 py-2.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2d6a4f] text-amber-200">
              <Sprout className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold leading-none">
                SURKO · Padrino
              </div>
              <div className="mt-0.5 text-[11px] text-[#dfd4bd]/75">
                {CAMPANA_METADATA.district}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {snapshot ? (
              <span className="rounded-full bg-white/10 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                D{snapshot.day}/{MAX_CAMPAIGN_DAYS}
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
        {!snapshot ? (
          <div className="rounded-2xl border border-white/10 bg-[#1d231a] p-8 text-center">
            <Sprout className="mx-auto h-8 w-8 animate-pulse text-[#52b788]" />
            <p className="mt-3 text-sm font-semibold">
              Conectando con la parcela de Cocachacra...
            </p>
            {lastError ? <p className="mt-2 text-xs text-red-300">{lastError}</p> : null}
          </div>
        ) : (
          <>
            {/* Compact 2-Tab Navigation */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#1d231a] p-1">
              <button
                type="button"
                onClick={() => setActiveTab("adoptar")}
                className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition ${
                  activeTab === "adoptar"
                    ? "bg-[#2d6a4f] text-[#f8f4ea]"
                    : "text-[#dfd4bd]/80"
                }`}
              >
                Adoptar Surco ({snapshot.economics.openCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("sello")}
                className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition ${
                  activeTab === "sello"
                    ? "bg-[#2d6a4f] text-[#f8f4ea]"
                    : "text-[#dfd4bd]/80"
                }`}
              >
                Mi Sello de Origen ({myLiveSurcos.length})
              </button>
            </div>

            {snapshot.weatherStress ? (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-400/50 bg-[#1b4332]/75 px-3 py-2 text-xs text-emerald-100">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>
                  <strong>Fondo de Respaldo 15 % activo:</strong> 30 Surcos de reserva junto a la Acequia Madre cubren toda merma (0 kg perdidos).
                </span>
              </div>
            ) : null}

            {activeTab === "sello" ? (
              myLiveSurcos.length > 0 ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#52b788]/40 bg-[#1b4332]/50 px-3.5 py-2.5 text-center text-xs font-semibold text-emerald-100">
                    Tu bandera 3D ya está plantada en Cocachacra. Este Sello se actualiza en vivo con cada Hito.
                  </div>

                  <SelloDeOrigenCard
                    surcos={myLiveSurcos}
                    day={snapshot.day}
                    hitoStage={snapshot.hitoStage}
                    hitoTimestamps={snapshot.hitoTimestamps}
                    weatherStress={snapshot.weatherStress}
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("adoptar")}
                      className="cursor-pointer rounded-xl border border-white/15 bg-[#1d231a] py-2.5 text-xs font-bold text-[#f8f4ea]"
                    >
                      Adoptar otro Surco
                    </button>
                    <Link
                      href="/"
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-[#151913]"
                    >
                      <Sprout className="h-4 w-4" />
                      Ver Gemelo 3D
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#1d231a] p-6 text-center space-y-3">
                  <p className="text-sm font-bold">Aún no adoptas un Surco</p>
                  <p className="text-xs text-[#dfd4bd]/80">
                    Elige Ajo B2B, Arroz IR43 o Canasta Mixta para plantar tu bandera 3D en tiempo real y recibir tu Sello de Origen.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("adoptar")}
                    className="cursor-pointer rounded-xl bg-[#2d6a4f] px-4 py-2 text-xs font-bold text-white"
                  >
                    Ir a elegir Surco
                  </button>
                </div>
              )
            ) : (
              <div className="space-y-3">
                {/* Concise Campaign Status Line */}
                <div className="flex items-center justify-between text-xs text-[#dfd4bd]">
                  <span className="font-semibold text-[#52b788]">{hitoDef.title}</span>
                  <span>
                    {CAMPANA_METADATA.productorName} · {snapshot.economics.adoptedCount}/170
                  </span>
                </div>

                {/* Primary Adoption Form (above the fold on phones!) */}
                <AdoptSurcoForm
                  values={formValues}
                  onChange={(next) => {
                    if (next.crop !== formValues.crop) {
                      setSelectedOpenCode(undefined);
                    }
                    setFormValues(next);
                  }}
                  preferredSurcoCode={selectedOpenCode}
                  openCount={snapshot.economics.openCount}
                  openByCrop={snapshot.economics.openByCrop}
                  onSubmitAdopt={handleAdopt}
                />

                {/* Optional Collapsible Sector-Zoom Picker (big thumb targets per crop sector) */}
                <div className="rounded-2xl border border-white/12 bg-[#1d231a]">
                  <button
                    type="button"
                    onClick={() => setSectorMapOpen((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-bold text-[#f8f4ea]"
                  >
                    <span className="flex items-center gap-2">
                      <Grid2x2 className="h-4 w-4 text-[#52b788]" />
                      {selectedOpenCode
                        ? `Surco elegido en mapa: ${selectedOpenCode}`
                        : `Elegir posición exacta en ${activeCropSpec.sectorLabel}`}
                    </span>
                    {sectorMapOpen ? (
                      <ChevronUp className="h-4 w-4 text-[#dfd4bd]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#dfd4bd]" />
                    )}
                  </button>

                  {sectorMapOpen ? (
                    <div className="space-y-2 border-t border-white/10 p-3">
                      <div className="flex items-center justify-between text-[11px] text-cyan-300">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Waves className="h-3.5 w-3.5" />
                          {activeCropSpec.waterSystemLabel}
                        </span>
                        <span className="font-mono text-[#dfd4bd]/75">
                          {snapshot.economics.openByCrop[formValues.crop]} libres
                        </span>
                      </div>

                      <div className={`grid gap-1.5 ${sectorGridColsClass[formValues.crop]}`}>
                        {sectorTiles.map((tile) => {
                          const isOpen = tile.status === "OPEN";
                          const isPicked = selectedOpenCode === tile.code;
                          const isMine = myCodes.includes(tile.code);

                          return (
                            <button
                              key={tile.code}
                              type="button"
                              disabled={!isOpen}
                              onClick={() =>
                                setSelectedOpenCode((prev) =>
                                  prev === tile.code ? undefined : tile.code,
                                )
                              }
                              className={`flex h-9 items-center justify-center rounded-lg font-mono text-[10px] font-bold transition ${
                                isPicked
                                  ? "border-2 border-amber-300 bg-amber-400 text-[#151913]"
                                  : isMine
                                    ? "border border-amber-400 bg-amber-500/35 text-amber-100"
                                    : isOpen
                                      ? "cursor-pointer border border-white/15 bg-[#2d241b] text-[#f8f4ea] hover:border-[#52b788]"
                                      : "cursor-not-allowed bg-[#2d6a4f]/45 text-[#dfd4bd]/50"
                              }`}
                            >
                              {tile.code.slice(2)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
