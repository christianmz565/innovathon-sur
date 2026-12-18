import { useState } from "react";
import {
  CheckCircle2,
  Droplets,
  FileCheck2,
  Lock,
  MapPin,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { CAMPANA_METADATA, PUNTOS_DE_RECOJO } from "../../shared/config";
import {
  formatPen,
  HITO_DEFINITIONS,
  VALLEY_BENCHMARKS,
  type CampanaEconomics,
  type HitoStage,
} from "../../shared/domain";
import type { DemoMode } from "../hooks/useLocalSandbox";
import { ValeDeInsumosCard } from "./ValeDeInsumosCard";

interface CustodiaLogisticaPanelProps {
  readonly economics: CampanaEconomics;
  readonly hitoStage: HitoStage;
  readonly weatherStress: boolean;
  readonly mode: DemoMode;
  readonly canControlLive: boolean;
  readonly onTriggerHito: (stage: 1 | 2 | 3) => void;
  readonly onToggleWeatherStress: (active: boolean) => void;
  readonly onFocusCamera: (preset: "reserva" | "logistica") => void;
}

export function CustodiaLogisticaPanel({
  economics,
  hitoStage,
  weatherStress,
  mode,
  canControlLive,
  onTriggerHito,
  onToggleWeatherStress,
  onFocusCamera,
}: CustodiaLogisticaPanelProps) {
  const [showValeQr, setShowValeQr] = useState(false);
  const canInteract = mode === "explore" || canControlLive;

  return (
    <div className="space-y-3 text-[#f8f4ea]">
      {/* Interactive 40 / 30 / 30 Hito Escrow Stepper */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display whitespace-nowrap text-sm font-bold text-[#f8f4ea]">
            Custodia (40 / 30 / 30)
          </h3>
          <span className="whitespace-nowrap font-mono text-xs font-bold text-[#52b788] tabular-nums">
            {formatPen(economics.escrowReleasedPen)} liberados
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {([1, 2, 3] as const).map((stage) => {
            const reached = hitoStage >= stage;
            const amount =
              stage === 1
                ? economics.hito1TotalPen
                : stage === 2
                  ? economics.hito2TotalPen
                  : economics.hito3TotalPen;
            const def = HITO_DEFINITIONS[stage];

            return (
              <button
                key={stage}
                type="button"
                onClick={() => onTriggerHito(stage)}
                title={
                  canInteract
                    ? `Activar ${def.title}`
                    : "Activa Explorar Local o PIN para disparar Hitos"
                }
                className={`cursor-pointer rounded-xl border px-2 py-2 text-left transition ${
                  reached
                    ? "border-[#52b788] bg-[#1b4332]/75 text-[#f8f4ea]"
                    : "border-white/12 bg-[#11150f] text-[#dfd4bd] hover:border-[#52b788]/60"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span>Hito {stage}</span>
                  {reached ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#52b788]" />
                  ) : !canInteract ? (
                    <Lock className="h-3 w-3 text-[#dfd4bd]/50" />
                  ) : (
                    <span className="font-mono opacity-75">{Math.round(def.trancheRatio * 100)}%</span>
                  )}
                </div>
                <div className="mt-0.5 text-[10px] text-[#dfd4bd]/80">
                  {stage === 1 ? "Siembra" : stage === 2 ? "GPS Día 65" : "Cosecha"}
                </div>
                <div className="mt-1 font-mono text-[11px] font-bold tabular-nums">
                  {formatPen(amount)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Vale de Insumos Quick Toggle */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#dfd4bd]/85">
            Hito 1: <strong className="font-mono text-[#52b788]">{formatPen(economics.hito1ValeInsumosPen)}</strong> en Vales ·{" "}
            <span className="font-mono">{formatPen(economics.hito1CashPen)}</span> jornales
          </span>
          <button
            type="button"
            onClick={() => setShowValeQr((prev) => !prev)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-[#f8f4ea] hover:bg-white/12"
          >
            <FileCheck2 className="h-3 w-3 text-[#52b788]" />
            {showValeQr ? "Ocultar Vale" : "Ver Vale QR"}
          </button>
        </div>

        {showValeQr ? (
          <ValeDeInsumosCard
            valeAmountPen={economics.hito1ValeInsumosPen}
            cashJornalesPen={economics.hito1CashPen}
            hitoStage={hitoStage}
            compact
          />
        ) : null}
      </div>

      {/* Fondo de Respaldo 15% Capacity & Stress Proof */}
      <div className="space-y-2 border-t border-white/10 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onFocusCamera("reserva")}
            className="flex cursor-pointer items-center gap-1.5 text-left text-xs font-bold text-[#f8f4ea] hover:text-[#52b788]"
          >
            <ShieldCheck
              className={`h-4 w-4 ${weatherStress ? "text-emerald-300" : "text-[#52b788]"}`}
            />
            <span>Fondo de Respaldo ({economics.reserveRatioPct} % · 30 Surcos)</span>
          </button>
          <span className="font-mono text-[11px] font-bold text-emerald-300 tabular-nums">
            0 kg perdidos
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#dfd4bd]/85">
          <span>
            {weatherStress
              ? `${economics.stressedSurcoCount} Surcos cubiertos · ${economics.reserveCompensatedKg} kg compensados`
              : `Reserva activa: ${economics.reserveCapacityKg} kg junto a Acequia Madre`}
          </span>
          <span className="font-mono tabular-nums">
            {economics.reserveUtilizationPct}% usado
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#3fa374] transition-all duration-300"
            style={{ width: `${Math.max(weatherStress ? 8 : 0, economics.reserveUtilizationPct)}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => onToggleWeatherStress(!weatherStress)}
          className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            weatherStress
              ? "bg-emerald-500 text-[#151913] hover:bg-emerald-400"
              : "bg-amber-500 text-[#151913] hover:bg-amber-400"
          }`}
        >
          <Droplets className="h-3.5 w-3.5" />
          {weatherStress
            ? "Normalizar riego (desactivar estrés)"
            : "Simular Estrés Hídrico y ver arcos de respaldo"}
        </button>
      </div>

      {/* Consolidated Logistics & Puntos de Recojo */}
      {!showValeQr ? (
        <div className="space-y-2 border-t border-white/10 pt-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onFocusCamera("logistica")}
              className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#f8f4ea] hover:text-cyan-300"
            >
              <Truck className="h-4 w-4 text-cyan-400" />
              <span>Flete Consolidado · Puntos de Recojo</span>
            </button>
            <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200 tabular-nums">
              -{economics.freightSavingsPct}% flete
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#dfd4bd]/85">
            <span>Cocachacra → Mollendo (25 km) → Arequipa (125 km)</span>
            <span className="font-mono font-bold text-[#f8f4ea] tabular-nums">
              ~S/ {VALLEY_BENCHMARKS.consolidatedFreightPerKgPen.toFixed(2)}/kg
            </span>
          </div>

          <div className="flex items-center justify-between text-[10px] text-[#dfd4bd]/75">
            <span>
              Carga actual: <strong className="font-mono text-[#f8f4ea]">{economics.totalGuaranteedKg} kg</strong> / {economics.truckCapacityKg} kg (camión 4 t)
            </span>
            <span>vs. S/ 8/pedido courier</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            {PUNTOS_DE_RECOJO.map((hub) => (
              <div
                key={hub.id}
                className="flex items-start gap-1.5 rounded-lg bg-[#11150f] px-2 py-1.5 text-[10px]"
              >
                <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#f8f4ea]">{hub.name}</div>
                  <div className="truncate text-[#dfd4bd]/70">
                    {hub.city} · {hub.distanceKmFromParcel} km
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[10px] text-[#dfd4bd]/65">
            Avalado con {CAMPANA_METADATA.juntaPartner} · Cero courier puerta a puerta.
          </p>
        </div>
      ) : null}
    </div>
  );
}
