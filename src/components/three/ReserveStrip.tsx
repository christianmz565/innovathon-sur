import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { RESERVE_TILE_COUNT, type SurcoRecord } from "../../../shared/domain";
import { getSectorBounds, tileGridToWorld } from "./fieldLayout";

interface ReserveStripProps {
  readonly reserveSurcos: readonly SurcoRecord[];
  readonly stressedSurcos: readonly SurcoRecord[];
  readonly weatherStress: boolean;
  readonly showLabels: boolean;
}

interface TransferArcData {
  readonly id: string;
  readonly curve: THREE.QuadraticBezierCurve3;
  readonly geometry: THREE.TubeGeometry;
}

function ReserveTransferBeam({
  arc,
  index,
}: {
  readonly arc: TransferArcData;
  readonly index: number;
}) {
  const orbRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!orbRef.current) {
      return;
    }
    const t = (state.clock.elapsedTime * 0.56 + index * 0.21) % 1;
    const pos = arc.curve.getPoint(t);
    orbRef.current.position.copy(pos);
  });

  return (
    <group>
      <mesh geometry={arc.geometry}>
        <meshStandardMaterial
          color="#34d399"
          emissive="#10b981"
          emissiveIntensity={1.35}
          transparent
          opacity={0.82}
        />
      </mesh>
      <mesh ref={orbRef}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial
          color="#ecfdf5"
          emissive="#34d399"
          emissiveIntensity={2.3}
        />
      </mesh>
    </group>
  );
}

export function ReserveStrip({
  reserveSurcos,
  stressedSurcos,
  weatherStress,
  showLabels,
}: ReserveStripProps) {
  const glowRef = useRef<THREE.MeshBasicMaterial>(null);
  const bounds = useMemo(() => getSectorBounds("RESERVE"), []);

  useFrame((state) => {
    if (!glowRef.current) {
      return;
    }
    const pulse = weatherStress
      ? 0.52 + Math.sin(state.clock.elapsedTime * 5) * 0.3
      : 0.22 + Math.sin(state.clock.elapsedTime * 1.8) * 0.08;
    glowRef.current.opacity = pulse;
  });

  const transferArcs = useMemo<TransferArcData[]>(() => {
    if (!weatherStress || stressedSurcos.length === 0 || reserveSurcos.length === 0) {
      return [];
    }

    return stressedSurcos.map((target, idx) => {
      const sourceTile = reserveSurcos[(idx * 5 + 2) % reserveSurcos.length];
      if (!sourceTile) {
        throw new Error("Reserve tile missing for Fondo de Respaldo transfer arc");
      }
      const [sx, , sz] = tileGridToWorld(sourceTile.rowIdx, sourceTile.colIdx);
      const [tx, , tz] = tileGridToWorld(target.rowIdx, target.colIdx);

      const start = new THREE.Vector3(sx, 0.35, sz);
      const end = new THREE.Vector3(tx, 0.42, tz);
      const dist = start.distanceTo(end);
      const mid = new THREE.Vector3(
        (sx + tx) / 2,
        Math.min(5.2, 1.9 + dist * 0.22 + (idx % 2) * 0.35),
        (sz + tz) / 2,
      );

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const geometry = new THREE.TubeGeometry(curve, 36, 0.045, 8, false);
      return {
        id: `${sourceTile.code}->${target.code}`,
        curve,
        geometry,
      };
    });
  }, [reserveSurcos, stressedSurcos, weatherStress]);

  return (
    <group>
      {/* Emerald glowing boundary under the 30 Reserve tiles (3 x 10 strip along Acequia Madre) */}
      <mesh position={[bounds.centerX, 0.015, 0]} receiveShadow>
        <boxGeometry args={[bounds.width + 0.24, 0.06, bounds.depth + 0.26]} />
        <meshBasicMaterial
          ref={glowRef}
          color={weatherStress ? "#34d399" : "#10b981"}
          transparent
          opacity={0.28}
        />
      </mesh>

      {showLabels || weatherStress ? (
        <Html
          position={[bounds.centerX, 0.55, bounds.maxZ + 0.72]}
          center
          distanceFactor={24}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div
            className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wide transition-all ${
              weatherStress
                ? "border-emerald-300 bg-emerald-700 text-white"
                : "border-emerald-300/70 bg-[#14291f]/92 text-emerald-100"
            }`}
          >
            {weatherStress
              ? `FONDO 15 % ACTIVO · ${stressedSurcos.length} SURCOS PROTEGIDOS · 0 KG PERDIDOS`
              : `FONDO DE RESPALDO · 15 % (${RESERVE_TILE_COUNT} SURCOS)`}
          </div>
        </Html>
      ) : null}

      {/* Animated emerald transfer beams when weather stress is active */}
      {transferArcs.map((arc, idx) => (
        <ReserveTransferBeam key={arc.id} arc={arc} index={idx} />
      ))}
    </group>
  );
}
