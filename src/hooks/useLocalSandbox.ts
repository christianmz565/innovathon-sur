import { useCallback, useRef, useState } from "react";
import {
  resolvePuntoDeRecojo,
  WEATHER_STRESS_TARGET_COUNT,
} from "../../shared/config";
import {
  calculateCampanaEconomics,
  CROP_CATALOG,
  HITO_DEFINITIONS,
  MAX_CAMPAIGN_DAYS,
  type SurcoRecord,
} from "../../shared/domain";
import type { CampanaStateSnapshot } from "../../shared/protocol";
import type {
  AdoptSurcoInput,
  AdoptSurcoResult,
  LiveAdoptionBanner,
} from "./useCampanaSocket";

export type DemoMode = "live" | "explore";

export function useLocalSandbox(liveSnapshot: CampanaStateSnapshot | null) {
  const [mode, setMode] = useState<DemoMode>("live");
  const [localSnapshot, setLocalSnapshot] = useState<CampanaStateSnapshot | null>(null);
  const [localFreshCodes, setLocalFreshCodes] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [localLatestAdoption, setLocalLatestAdoption] =
    useState<LiveAdoptionBanner | null>(null);

  const localRef = useRef<CampanaStateSnapshot | null>(null);
  localRef.current = localSnapshot;

  const markLocalFresh = useCallback((codes: readonly string[]) => {
    setLocalFreshCodes((prev) => {
      const next = new Set(prev);
      for (const c of codes) next.add(c);
      return next;
    });
    window.setTimeout(() => {
      setLocalFreshCodes((prev) => {
        const next = new Set(prev);
        for (const c of codes) next.delete(c);
        return next;
      });
    }, 5200);
  }, []);

  const enterExploreMode = useCallback(() => {
    if (!liveSnapshot) {
      return;
    }
    const clone: CampanaStateSnapshot = {
      ...liveSnapshot,
      hitoTimestamps: { ...liveSnapshot.hitoTimestamps },
      surcos: liveSnapshot.surcos.map((s) => ({ ...s })),
      economics: { ...liveSnapshot.economics },
    };
    localRef.current = clone;
    setLocalSnapshot(clone);
    setMode("explore");
  }, [liveSnapshot]);

  const exitExploreMode = useCallback(() => {
    setMode("live");
    setLocalLatestAdoption(null);
  }, []);

  const setLocalDay = useCallback((day: number): CampanaStateSnapshot => {
    const base = localRef.current;
    if (!base) {
      throw new Error("El modo de exploración local aún no está inicializado.");
    }
    const clamped = Math.max(0, Math.min(MAX_CAMPAIGN_DAYS, Math.round(day)));
    const next: CampanaStateSnapshot = {
      ...base,
      day: clamped,
      updatedAt: Date.now(),
    };
    localRef.current = next;
    setLocalSnapshot(next);
    return next;
  }, []);

  const triggerLocalHito = useCallback((stage: 1 | 2 | 3): CampanaStateSnapshot => {
    const base = localRef.current;
    if (!base) {
      throw new Error("El modo de exploración local aún no está inicializado.");
    }
    const now = Date.now();
    const targetDay = HITO_DEFINITIONS[stage].targetDay;
    const nextDay = Math.max(base.day, targetDay);
    const nextTimestamps = {
      hito1At: stage >= 1 ? (base.hitoTimestamps.hito1At ?? now) : base.hitoTimestamps.hito1At,
      hito2At: stage >= 2 ? (base.hitoTimestamps.hito2At ?? now) : base.hitoTimestamps.hito2At,
      hito3At: stage >= 3 ? (base.hitoTimestamps.hito3At ?? now) : base.hitoTimestamps.hito3At,
    };
    const next: CampanaStateSnapshot = {
      ...base,
      day: nextDay,
      hitoStage: stage,
      hitoTimestamps: nextTimestamps,
      updatedAt: now,
      economics: calculateCampanaEconomics(base.surcos, stage, base.weatherStress),
    };
    localRef.current = next;
    setLocalSnapshot(next);
    return next;
  }, []);

  const toggleLocalWeatherStress = useCallback((active: boolean): CampanaStateSnapshot => {
    const base = localRef.current;
    if (!base) {
      throw new Error("El modo de exploración local aún no está inicializado.");
    }
    const adoptedSorted = base.surcos
      .filter((s) => s.kind === "ADOPTABLE" && s.status === "ADOPTED")
      .sort((a, b) => (b.adoptedAt ?? 0) - (a.adoptedAt ?? 0) || a.code.localeCompare(b.code));
    const stressedSet = new Set(
      active ? adoptedSorted.slice(0, WEATHER_STRESS_TARGET_COUNT).map((s) => s.code) : [],
    );
    const nextSurcos: SurcoRecord[] = base.surcos.map((s) => ({
      ...s,
      stressed: stressedSet.has(s.code),
    }));
    const next: CampanaStateSnapshot = {
      ...base,
      weatherStress: active,
      updatedAt: Date.now(),
      surcos: nextSurcos,
      economics: calculateCampanaEconomics(nextSurcos, base.hitoStage, active),
    };
    localRef.current = next;
    setLocalSnapshot(next);
    return next;
  }, []);

  const adoptLocalSurco = useCallback(
    (input: AdoptSurcoInput): AdoptSurcoResult => {
      const base = localRef.current;
      if (!base) {
        throw new Error("El modo de exploración local aún no está inicializado.");
      }

      const selectedCodes: string[] = [];
      if (input.preferredSurcoCode) {
        const target = base.surcos.find((s) => s.code === input.preferredSurcoCode);
        if (!target || target.kind !== "ADOPTABLE" || target.status !== "OPEN") {
          throw new Error(
            `El Surco ${input.preferredSurcoCode} ya está ocupado o pertenece al Fondo de Respaldo.`,
          );
        }
        selectedCodes.push(target.code);
      }

      const needed = input.quantity - selectedCodes.length;
      if (needed > 0) {
        const openCandidates = base.surcos
          .filter(
            (s) =>
              s.kind === "ADOPTABLE" &&
              s.status === "OPEN" &&
              !selectedCodes.includes(s.code),
          )
          .sort((a, b) => {
            const aMatch = a.zoneCrop === input.crop ? 0 : 1;
            const bMatch = b.zoneCrop === input.crop ? 0 : 1;
            if (aMatch !== bMatch) return aMatch - bMatch;
            return a.rowIdx - b.rowIdx || a.colIdx - b.colIdx;
          });

        for (const tile of openCandidates.slice(0, needed)) {
          selectedCodes.push(tile.code);
        }
      }

      if (selectedCodes.length < input.quantity) {
        throw new Error(`Solo quedan ${selectedCodes.length} Surcos libres en la simulación.`);
      }

      const spec = CROP_CATALOG[input.crop];
      const now = Date.now();
      const resolvedHub = resolvePuntoDeRecojo(input.puntoRecojoId, selectedCodes[0]!);
      const selectedSet = new Set(selectedCodes);

      const nextSurcos: SurcoRecord[] = base.surcos.map((s) =>
        selectedSet.has(s.code)
          ? {
              ...s,
              status: "ADOPTED",
              padrinoName: input.padrinoName,
              padrinoType: input.padrinoType,
              crop: input.crop,
              puntoRecojoId: resolvedHub.id,
              pricePen: spec.pricePen,
              guaranteedKg: spec.guaranteedKg,
              adoptedAt: now,
            }
          : s,
      );

      const next: CampanaStateSnapshot = {
        ...base,
        updatedAt: now,
        surcos: nextSurcos,
        economics: calculateCampanaEconomics(nextSurcos, base.hitoStage, base.weatherStress),
      };

      localRef.current = next;
      setLocalSnapshot(next);
      markLocalFresh(selectedCodes);
      setLocalLatestAdoption({
        id: `local-${now}`,
        padrinoName: input.padrinoName,
        padrinoType: input.padrinoType,
        crop: input.crop,
        adoptedCodes: selectedCodes,
        receivedAt: now,
        isLocalSandbox: true,
      });

      return { adoptedCodes: selectedCodes, state: next };
    },
    [markLocalFresh],
  );

  return {
    mode,
    activeSnapshot: mode === "explore" && localSnapshot ? localSnapshot : liveSnapshot,
    localFreshCodes,
    localLatestAdoption,
    dismissLocalAdoption: () => setLocalLatestAdoption(null),
    enterExploreMode,
    exitExploreMode,
    setLocalDay,
    triggerLocalHito,
    toggleLocalWeatherStress,
    adoptLocalSurco,
  };
}
