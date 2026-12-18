import { useMemo, useState } from "react";
import { Building2, CheckCircle2, Sliders, TrendingUp } from "lucide-react";
import {
  calculateScaleProjection,
  formatPen,
  formatPenCompact,
  MIN_VIABLE_SURCOS,
  PILOT_1_PROJECTION,
  VALLEY_BENCHMARKS,
  YEAR_1_PROJECTION,
  type CampanaEconomics,
} from "../../shared/domain";

type EconomyScope = "live" | "pilot1" | "year1" | "sim";

interface ScaleSimulatorPanelProps {
  readonly economics: CampanaEconomics;
}

export function ScaleSimulatorPanel({ economics }: ScaleSimulatorPanelProps) {
  const [scope, setScope] = useState<EconomyScope>("live");
  const [simSurcos, setSimSurcos] = useState<number>(VALLEY_BENCHMARKS.pilotTargetSurcos);

  const simProjection = useMemo(() => calculateScaleProjection(simSurcos), [simSurcos]);

  const activeData = useMemo(() => {
    switch (scope) {
      case "live":
        return {
          title: "Sala Activa (Cuadrante 1 de 4)",
          subtitle: `${economics.adoptedCount} Surcos adoptados · ${economics.committedAreaM2} m² comprometidos`,
          badge: "En vivo · SQLite DO",
          gmvPen: economics.gmvPen,
          productorPen: economics.productorTotalPen,
          logisticaPen: economics.logisticaTotalPen,
          surkoPen: economics.surkoTotalPen,
          acopiadorPen: economics.acopiadorBaselinePen,
          productorGainPct: economics.productorGainPct,
          totalKg: economics.totalGuaranteedKg,
          padrinoSavingsPen: economics.padrinoSavingsPen,
          operatingCostPen: null as number | null,
          netSurplusPen: null as number | null,
          isProjection: false,
        };
      case "pilot1":
        return {
          title: "Piloto #1 · Mar–Jun 2027 (0.5 ha)",
          subtitle: `800 Surcos (450 Ajo · 100 Arroz · 250 Mixta) · 2 Productores · 15 locales`,
          badge: "Meta estimada · Ficha Técnica",
          gmvPen: PILOT_1_PROJECTION.gmvPen,
          productorPen: PILOT_1_PROJECTION.productorTotalPen,
          logisticaPen: PILOT_1_PROJECTION.logisticaTotalPen,
          surkoPen: PILOT_1_PROJECTION.surkoTotalPen,
          acopiadorPen: PILOT_1_PROJECTION.acopiadorBaselinePen,
          productorGainPct: PILOT_1_PROJECTION.productorGainPct,
          totalKg: PILOT_1_PROJECTION.totalGuaranteedKg,
          padrinoSavingsPen: null as number | null,
          operatingCostPen: PILOT_1_PROJECTION.operatingCostPen,
          netSurplusPen: PILOT_1_PROJECTION.netSurplusPen,
          isProjection: true,
        };
      case "year1":
        return {
          title: "Escala Año 1 · Valle de Tambo (5 ha)",
          subtitle: `8,000 Surcos · ${VALLEY_BENCHMARKS.year1TargetProductoresLabel} Productores · ${VALLEY_BENCHMARKS.year1TargetRestaurantsLabel} locales`,
          badge: "Proyección Año 1 · Ficha Técnica",
          gmvPen: YEAR_1_PROJECTION.gmvPen,
          productorPen: YEAR_1_PROJECTION.productorTotalPen,
          logisticaPen: YEAR_1_PROJECTION.logisticaTotalPen,
          surkoPen: YEAR_1_PROJECTION.surkoTotalPen,
          acopiadorPen: YEAR_1_PROJECTION.acopiadorBaselinePen,
          productorGainPct: YEAR_1_PROJECTION.productorGainPct,
          totalKg: YEAR_1_PROJECTION.totalGuaranteedKg,
          padrinoSavingsPen: null as number | null,
          operatingCostPen: YEAR_1_PROJECTION.operatingCostPen,
          netSurplusPen: YEAR_1_PROJECTION.netSurplusPen,
          isProjection: true,
        };
      case "sim":
        return {
          title: `Simulador (${simProjection.surcoCount.toLocaleString("es-PE")} Surcos · ${simProjection.totalAreaHa} ha)`,
          subtitle: `${simProjection.productoresEstimated} Productor(es) · ${simProjection.truckTrips} camión(es) consolidados`,
          badge: "Proyección interactiva",
          gmvPen: simProjection.gmvPen,
          productorPen: simProjection.productorTotalPen,
          logisticaPen: simProjection.logisticaTotalPen,
          surkoPen: simProjection.surkoTotalPen,
          acopiadorPen: simProjection.acopiadorBaselinePen,
          productorGainPct: simProjection.productorGainPct,
          totalKg: simProjection.totalGuaranteedKg,
          padrinoSavingsPen: null as number | null,
          operatingCostPen: simProjection.operatingCostPen,
          netSurplusPen: simProjection.netSurplusPen,
          isProjection: true,
        };
    }
  }, [economics, scope, simProjection]);

  const acopiadorRatio =
    activeData.productorPen > 0
      ? Math.min(100, Math.round((activeData.acopiadorPen / activeData.productorPen) * 100))
      : 0;
  const fmt = activeData.gmvPen >= 10_000 ? formatPenCompact : formatPen;

  return (
    <div className="space-y-3 text-[#f8f4ea]">
      {/* Scope Switcher */}
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#11150f] p-1">
        {(
          [
            { id: "live", label: "Vivo" },
            { id: "pilot1", label: "Piloto 0.5h" },
            { id: "year1", label: "Año 1 (5h)" },
            { id: "sim", label: "Simular" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setScope(tab.id)}
            className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-semibold transition ${
              scope === tab.id
                ? "bg-[#2d6a4f] text-[#f8f4ea]"
                : "text-[#dfd4bd]/75 hover:text-[#f8f4ea]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Header Context + Honesty Label */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold leading-snug text-[#f8f4ea]">
            {activeData.title}
          </h3>
          <p className="text-[11px] text-[#dfd4bd]/80">{activeData.subtitle}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            activeData.isProjection
              ? "bg-amber-500/20 text-amber-200"
              : "bg-emerald-500/20 text-emerald-200"
          }`}
        >
          {activeData.badge}
        </span>
      </div>

      {/* Interactive Scale Slider when in Simulador */}
      {scope === "sim" ? (
        <div className="space-y-1.5 border-y border-white/10 py-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-[#dfd4bd]">
              <Sliders className="h-3.5 w-3.5 text-[#52b788]" />
              Escala de Campaña
            </span>
            <span className="font-mono font-bold text-amber-300 tabular-nums">
              {simSurcos.toLocaleString("es-PE")} Surcos ({simProjection.totalAreaHa} ha)
            </span>
          </div>
          <input
            type="range"
            min={MIN_VIABLE_SURCOS}
            max={VALLEY_BENCHMARKS.year1TargetSurcos}
            step={20}
            value={simSurcos}
            aria-label="Cantidad de Surcos proyectados"
            onChange={(e) => setSimSurcos(Number.parseInt(e.target.value, 10))}
            className="surko-range w-full"
          />
          <div className="flex justify-between font-mono text-[10px] text-[#dfd4bd]/65">
            <span>20 (piso)</span>
            <span>800 (Piloto #1)</span>
            <span>8,000 (Año 1)</span>
          </div>
        </div>
      ) : null}

      {/* Productor vs. Acopiador Comparison */}
      <div className="space-y-2 border-t border-white/10 pt-2.5">
        <div className="flex items-baseline justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#f8f4ea]">
            <TrendingUp className="h-3.5 w-3.5 text-[#52b788]" />
            Productor vía Surko (70 %)
          </span>
          <span className="font-mono text-base font-bold text-[#52b788] tabular-nums">
            {fmt(activeData.productorPen)}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-full rounded-full bg-[#3fa374]" />
        </div>

        <div className="flex items-baseline justify-between text-xs">
          <span className="text-[#dfd4bd]/80">Mismo volumen al acopiador en chacra</span>
          <span className="font-mono font-semibold text-amber-200 tabular-nums">
            {fmt(activeData.acopiadorPen)}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-amber-600 transition-all duration-300"
            style={{ width: `${acopiadorRatio}%` }}
          />
        </div>

        <div className="flex items-center justify-between pt-0.5 text-[11px]">
          <span className="text-[#dfd4bd]/80">
            Ajo: <strong className="font-mono text-[#f8f4ea]">S/ 7.70/kg</strong> vs. S/ 3.50–4.50/kg
          </span>
          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono font-bold text-emerald-200 tabular-nums">
            +{activeData.productorGainPct}% neto
          </span>
        </div>
      </div>

      {/* Transparent 70 / 12 / 18 Revenue Split */}
      <div className="space-y-2 border-t border-white/10 pt-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#f8f4ea]">Reparto 70 / 12 / 18</span>
          <span className="font-mono text-xs font-bold text-[#f8f4ea] tabular-nums">
            GMV {fmt(activeData.gmvPen)} · {activeData.totalKg.toLocaleString("es-PE")} kg
          </span>
        </div>

        <div className="flex h-2.5 w-full overflow-hidden rounded-full">
          <div className="bg-[#3fa374]" style={{ width: "70%" }} title="70% Productor" />
          <div className="bg-[#0891b2]" style={{ width: "12%" }} title="12% Logística" />
          <div className="bg-[#d97706]" style={{ width: "18%" }} title="18% Surko" />
        </div>

        <div className="grid grid-cols-3 gap-2 text-[11px]">
          <div>
            <div className="text-[#dfd4bd]/75">70 % Productor</div>
            <div className="font-mono font-bold text-[#52b788] tabular-nums">
              {fmt(activeData.productorPen)}
            </div>
          </div>
          <div>
            <div className="text-[#dfd4bd]/75">12 % Logística</div>
            <div className="font-mono font-bold text-cyan-300 tabular-nums">
              {fmt(activeData.logisticaPen)}
            </div>
          </div>
          <div>
            <div className="text-[#dfd4bd]/75">18 % Surko</div>
            <div className="font-mono font-bold text-amber-300 tabular-nums">
              {fmt(activeData.surkoPen)}
            </div>
          </div>
        </div>
      </div>

      {/* Break-Even / Padrino Savings Proof */}
      <div className="border-t border-white/10 pt-2.5 text-[11px] space-y-1.5">
        {activeData.operatingCostPen !== null && activeData.netSurplusPen !== null ? (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[#dfd4bd]/85">
                Comisión Surko (18 %) vs. presupuesto ({fmt(activeData.operatingCostPen)})
              </span>
              <span
                className={`inline-flex items-center gap-1 font-mono font-bold tabular-nums ${
                  activeData.netSurplusPen >= 0 ? "text-[#52b788]" : "text-amber-300"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {activeData.netSurplusPen >= 0 ? "+" : ""}
                {fmt(activeData.netSurplusPen)}
              </span>
            </div>
            <p className="flex items-center gap-1.5 text-[#dfd4bd]/75">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>
                Fase 2: Surcos Corporativos ESG (TISUR/TASA) + {VALLEY_BENCHMARKS.agrovetRebatePhase2Label}.
              </span>
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[#dfd4bd]/85">Ahorro estimado del Padrino vs. Avelino Cáceres</span>
              <span className="font-mono font-bold text-[#52b788] tabular-nums">
                +{formatPen(Math.max(0, activeData.padrinoSavingsPen ?? 0))}
              </span>
            </div>
            <p className="text-[#dfd4bd]/75">
              Ajo bloqueado a <strong className="font-mono text-[#f8f4ea]">S/ 11/kg</strong> frente a S/ 8–16/kg (y picos S/ 30+) en Arequipa.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
