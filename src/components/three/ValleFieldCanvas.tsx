import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { CameraControls, Html } from "@react-three/drei";
import type CameraControlsImpl from "camera-controls";
import { CAMERA_PRESETS, type CameraPresetId } from "../../../shared/config";
import type { HitoStage, SurcoRecord } from "../../../shared/domain";
import { getSectorBounds, tileGridToWorld } from "./fieldLayout";
import { PadrinoFlag } from "./PadrinoFlag";
import { ParcelInfrastructure } from "./ParcelInfrastructure";
import { ReserveStrip } from "./ReserveStrip";
import { RioTamboSystem } from "./RioTamboSystem";
import { SurcoCropInstanced } from "./SurcoCropInstanced";
import { SurcoFieldInstanced } from "./SurcoFieldInstanced";
import { ValleEnvironment } from "./ValleEnvironment";

interface ValleFieldCanvasProps {
  readonly surcos: readonly SurcoRecord[];
  readonly day: number;
  readonly hitoStage: HitoStage;
  readonly weatherStress: boolean;
  readonly selectedSurcoCode: string | null;
  readonly freshAdoptionCodes: ReadonlySet<string>;
  readonly cameraPreset: CameraPresetId;
  readonly cameraPresetNonce: number;
  readonly focusSurcoCode: string | null;
  readonly focusSurcoNonce: number;
  readonly showLabels: boolean;
  readonly onHoverSurco: (surco: SurcoRecord | null) => void;
  readonly onSelectSurco: (surco: SurcoRecord) => void;
}

function CameraRig({
  cameraPreset,
  cameraPresetNonce,
  focusSurco,
  focusSurcoNonce,
}: {
  readonly cameraPreset: CameraPresetId;
  readonly cameraPresetNonce: number;
  readonly focusSurco: SurcoRecord | null;
  readonly focusSurcoNonce: number;
}) {
  const controlsRef = useRef<CameraControlsImpl>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) {
      return;
    }
    const spec = CAMERA_PRESETS[cameraPreset];
    const smooth = initializedRef.current;
    initializedRef.current = true;
    void controls.setLookAt(
      spec.position[0],
      spec.position[1],
      spec.position[2],
      spec.target[0],
      spec.target[1],
      spec.target[2],
      smooth,
    );
  }, [cameraPreset, cameraPresetNonce]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !focusSurco || focusSurcoNonce === 0) {
      return;
    }
    const [tx, , tz] = tileGridToWorld(focusSurco.rowIdx, focusSurco.colIdx);
    void controls.setLookAt(tx + 6.8, 7.2, tz + 9.2, tx + 2.0, 0.3, tz, true);
  }, [focusSurco, focusSurcoNonce]);

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      minDistance={5.5}
      maxDistance={52}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2.18}
      smoothTime={0.6}
      draggingSmoothTime={0.14}
    />
  );
}

function SectorSignposts({ showLabels }: { readonly showLabels: boolean }) {
  const ajo = useMemo(() => getSectorBounds("AJO"), []);
  const arroz = useMemo(() => getSectorBounds("ARROZ"), []);
  const mixta = useMemo(() => getSectorBounds("MIXTA"), []);

  if (!showLabels) {
    return null;
  }

  return (
    <group>
      {[
        { label: "Sector A · Ajo (80)", x: ajo.centerX, z: ajo.maxZ + 0.72, cls: "border-amber-300/75 bg-[#261a0e]/92 text-amber-100" },
        { label: "Sector B · Arroz Pozas (50)", x: arroz.centerX, z: arroz.maxZ + 0.72, cls: "border-cyan-300/75 bg-[#0c242d]/92 text-cyan-100" },
        { label: "Sector C · Mixta (40)", x: mixta.centerX, z: mixta.maxZ + 0.72, cls: "border-orange-300/75 bg-[#2a160e]/92 text-orange-100" },
      ].map((sign) => (
        <Html
          key={sign.label}
          position={[sign.x, 0.45, sign.z]}
          center
          distanceFactor={26}
          zIndexRange={[6, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${sign.cls}`}>
            {sign.label}
          </div>
        </Html>
      ))}
    </group>
  );
}

export function ValleFieldCanvas({
  surcos,
  day,
  hitoStage,
  weatherStress,
  selectedSurcoCode,
  freshAdoptionCodes,
  cameraPreset,
  cameraPresetNonce,
  focusSurcoCode,
  focusSurcoNonce,
  showLabels,
  onHoverSurco,
  onSelectSurco,
}: ValleFieldCanvasProps) {
  const [hoveredSurcoCode, setHoveredSurcoCode] = useState<string | null>(null);

  const reserveSurcos = useMemo(
    () => surcos.filter((s) => s.kind === "RESERVE"),
    [surcos],
  );
  const adoptedSurcos = useMemo(
    () =>
      surcos.filter(
        (s) =>
          s.status === "ADOPTED" &&
          s.padrinoName !== null &&
          s.padrinoType !== null &&
          s.crop !== null,
      ),
    [surcos],
  );
  const stressedSurcos = useMemo(
    () => adoptedSurcos.filter((s) => s.stressed),
    [adoptedSurcos],
  );
  const focusSurco = useMemo(
    () => (focusSurcoCode ? surcos.find((s) => s.code === focusSurcoCode) ?? null : null),
    [focusSurcoCode, surcos],
  );

  // Show clean, non-overlapping anchor nameplates (up to 5: anchor B2B + 1 per B2C sector); hover/click/fresh always shows
  const primaryLabelCodes = useMemo(() => {
    const seenNames = new Set<string>();
    const seenB2cCrops = new Set<string>();
    const codes = new Set<string>();
    for (const s of adoptedSurcos) {
      if (!s.padrinoName || seenNames.has(s.padrinoName)) {
        continue;
      }
      if (s.padrinoType === "B2B" && codes.size < 3) {
        seenNames.add(s.padrinoName);
        codes.add(s.code);
      } else if (s.padrinoType === "B2C" && s.crop && !seenB2cCrops.has(s.crop)) {
        seenNames.add(s.padrinoName);
        seenB2cCrops.add(s.crop);
        codes.add(s.code);
      }
    }
    return codes;
  }, [adoptedSurcos]);

  const handleHover = (surco: SurcoRecord | null) => {
    setHoveredSurcoCode(surco ? surco.code : null);
    onHoverSurco(surco);
  };

  return (
    <div className="h-full w-full overflow-hidden">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [16.5, 15.8, 24.5], fov: 36, near: 0.1, far: 260 }}
      >
        <ValleEnvironment day={day} weatherStress={weatherStress} />
        <RioTamboSystem weatherStress={weatherStress} />
        <ParcelInfrastructure day={day} hitoStage={hitoStage} showLabels={showLabels} />

        <ReserveStrip
          reserveSurcos={reserveSurcos}
          stressedSurcos={stressedSurcos}
          weatherStress={weatherStress}
          showLabels={showLabels}
        />

        <SectorSignposts showLabels={showLabels} />

        <SurcoFieldInstanced
          surcos={surcos}
          day={day}
          weatherStress={weatherStress}
          selectedSurcoCode={selectedSurcoCode}
          hoveredSurcoCode={hoveredSurcoCode}
          onHoverSurco={handleHover}
          onSelectSurco={onSelectSurco}
        />

        <SurcoCropInstanced
          surcos={surcos}
          day={day}
          weatherStress={weatherStress}
        />

        {adoptedSurcos.map((surco) => {
          const pos = tileGridToWorld(surco.rowIdx, surco.colIdx);
          const isFresh = freshAdoptionCodes.has(surco.code);
          const isSelected = selectedSurcoCode === surco.code;
          const isHovered = hoveredSurcoCode === surco.code;
          return (
            <PadrinoFlag
              key={surco.code}
              position={pos}
              code={surco.code}
              padrinoName={surco.padrinoName!}
              padrinoType={surco.padrinoType!}
              crop={surco.crop!}
              isFreshAdoption={isFresh}
              showLabel={
                isSelected ||
                isHovered ||
                isFresh ||
                (showLabels && primaryLabelCodes.has(surco.code))
              }
              stressed={weatherStress && surco.stressed}
            />
          );
        })}

        <CameraRig
          cameraPreset={cameraPreset}
          cameraPresetNonce={cameraPresetNonce}
          focusSurco={focusSurco}
          focusSurcoNonce={focusSurcoNonce}
        />
      </Canvas>
    </div>
  );
}
