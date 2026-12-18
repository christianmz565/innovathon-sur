import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { CAMPANA_METADATA } from "../../../shared/config";
import type { HitoStage } from "../../../shared/domain";
import { FIELD_MAX_Z, FIELD_MIN_X } from "./fieldLayout";

interface ParcelInfrastructureProps {
  readonly day: number;
  readonly hitoStage: HitoStage;
  readonly showLabels: boolean;
}

function ConsolidatedTruck({ visible }: { readonly visible: boolean }) {
  const truckRef = useRef<THREE.Group>(null);
  const posXRef = useRef(visible ? 4.2 : 24);

  useFrame((_, delta) => {
    if (!truckRef.current) {
      return;
    }
    const targetX = visible ? 4.2 : 26;
    posXRef.current = THREE.MathUtils.lerp(
      posXRef.current,
      targetX,
      Math.min(1, delta * 2.4),
    );
    truckRef.current.position.x = posXRef.current;
    truckRef.current.visible = posXRef.current < 24.5;
  });

  return (
    <group ref={truckRef} position={[visible ? 4.2 : 26, 0.05, FIELD_MAX_Z + 2.4]}>
      {/* Chassis */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.22, 1.65]} />
        <meshStandardMaterial color="#272c2a" roughness={0.7} />
      </mesh>

      {/* Cab (facing west toward loading area) */}
      <mesh position={[-1.65, 1.05, 0]} castShadow>
        <boxGeometry args={[1.25, 1.12, 1.56]} />
        <meshStandardMaterial color="#f5efe6" roughness={0.45} />
      </mesh>
      {/* Windshield */}
      <mesh position={[-2.28, 1.18, 0]}>
        <boxGeometry args={[0.04, 0.54, 1.32]} />
        <meshStandardMaterial color="#1d3544" roughness={0.18} metalness={0.45} />
      </mesh>
      {/* Headlights */}
      <mesh position={[-2.29, 0.68, -0.52]}>
        <boxGeometry args={[0.04, 0.16, 0.22]} />
        <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[-2.29, 0.68, 0.52]}>
        <boxGeometry args={[0.04, 0.16, 0.22]} />
        <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={0.9} />
      </mesh>

      {/* Surko Emerald Cargo Canopy */}
      <mesh position={[0.68, 1.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.05, 1.56, 1.66]} />
        <meshStandardMaterial color="#2d6a4f" roughness={0.62} />
      </mesh>
      {/* Warm ochre stripe on cargo box */}
      <mesh position={[0.68, 1.32, 0.84]}>
        <boxGeometry args={[2.8, 0.26, 0.02]} />
        <meshStandardMaterial color="#d97706" roughness={0.5} />
      </mesh>
      <mesh position={[0.68, 1.32, -0.84]}>
        <boxGeometry args={[2.8, 0.26, 0.02]} />
        <meshStandardMaterial color="#d97706" roughness={0.5} />
      </mesh>

      {/* Wheels */}
      {[
        [-1.5, 0.28, 0.82],
        [-1.5, 0.28, -0.82],
        [1.25, 0.28, 0.82],
        [1.25, 0.28, -0.82],
      ].map(([wx, wy, wz], idx) => (
        <mesh
          key={idx}
          position={[wx!, wy!, wz!]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.34, 0.34, 0.22, 12]} />
          <meshStandardMaterial color="#1b1e1c" roughness={0.9} />
        </mesh>
      ))}

      {/* Stacked harvest crates ready to load beside truck */}
      {[
        [2.75, 0.2, -0.32],
        [2.75, 0.2, 0.32],
        [2.75, 0.56, 0],
      ].map(([cx, cy, cz], idx) => (
        <mesh key={idx} position={[cx!, cy!, cz!]} castShadow>
          <boxGeometry args={[0.56, 0.36, 0.52]} />
          <meshStandardMaterial color="#b45309" roughness={0.82} />
        </mesh>
      ))}
    </group>
  );
}

function GpsVerificationBeacon({
  active,
  showLabels,
}: {
  readonly active: boolean;
  readonly showLabels: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ringRef.current || !active) {
      return;
    }
    const pulse = 1 + (state.clock.elapsedTime % 1.8) * 0.9;
    ringRef.current.scale.set(pulse, pulse, 1);
    const mat = ringRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = Math.max(0, 0.72 * (1 - (state.clock.elapsedTime % 1.8) / 1.8));
  });

  if (!active) {
    return null;
  }

  return (
    <group position={[0.4, 0.22, 0.1]}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.72, 28]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.65} />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 2.4, 8]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, 2.45, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#0891b2"
          emissiveIntensity={1.6}
          roughness={0.2}
        />
      </mesh>
      {showLabels ? (
        <Html
          position={[0, 2.95, 0]}
          center
          distanceFactor={24}
          zIndexRange={[8, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="whitespace-nowrap rounded-full border border-cyan-300/75 bg-[#0f2229]/92 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-100">
            GPS Verificado · {CAMPANA_METADATA.gpsCoords}
          </div>
        </Html>
      ) : null}
    </group>
  );
}

export function ParcelInfrastructure({
  day,
  hitoStage,
  showLabels,
}: ParcelInfrastructureProps) {
  const roadZ = FIELD_MAX_Z + 2.4;
  const truckVisible = day >= 92 || hitoStage === 3;
  const showAgrovetSupplies = hitoStage >= 1 || day >= 12;

  return (
    <group>
      {/* South Rural Access Track (Trocha carrozable Cocachacra -> Mollendo/Arequipa) */}
      <mesh position={[6, -0.26, roadZ]} receiveShadow>
        <boxGeometry args={[92, 0.08, 3.1]} />
        <meshStandardMaterial color="#a68d68" roughness={0.97} />
      </mesh>
      {/* Tire ruts along rural road */}
      <mesh position={[6, -0.215, roadZ - 0.58]} receiveShadow>
        <boxGeometry args={[92, 0.02, 0.34]} />
        <meshStandardMaterial color="#8c7453" roughness={0.98} />
      </mesh>
      <mesh position={[6, -0.215, roadZ + 0.58]} receiveShadow>
        <boxGeometry args={[92, 0.02, 0.34]} />
        <meshStandardMaterial color="#8c7453" roughness={0.98} />
      </mesh>

      {/* Casa de Chacra / Almacén de Don Jesús Paredes */}
      <group position={[FIELD_MIN_X + 1.8, -0.15, FIELD_MAX_Z + 5.6]}>
        {/* Concrete base */}
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[4.6, 0.2, 3.3]} />
          <meshStandardMaterial color="#9e9588" roughness={0.92} />
        </mesh>
        {/* Whitewashed adobe walls */}
        <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.1, 1.75, 2.75]} />
          <meshStandardMaterial color="#ebe2d2" roughness={0.9} />
        </mesh>
        {/* Terracotta sloped shed roof */}
        <mesh position={[0, 2.08, 0]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[4.65, 0.14, 3.35]} />
          <meshStandardMaterial color="#a64b2a" roughness={0.78} />
        </mesh>
        {/* Wooden barn door */}
        <mesh position={[0.4, 0.85, -1.39]}>
          <boxGeometry args={[1.05, 1.38, 0.05]} />
          <meshStandardMaterial color="#6b4423" roughness={0.88} />
        </mesh>
        {/* Small window */}
        <mesh position={[-1.1, 1.15, -1.39]}>
          <boxGeometry args={[0.65, 0.52, 0.05]} />
          <meshStandardMaterial color="#2a3b42" roughness={0.4} />
        </mesh>

        {/* Hito 1 Vales de Insumos Agrovet Supplies (seed & NPK sacks on pallet) */}
        {showAgrovetSupplies ? (
          <group position={[3.0, 0.12, -0.4]}>
            <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
              <boxGeometry args={[1.45, 0.12, 1.25]} />
              <meshStandardMaterial color="#855a34" roughness={0.92} />
            </mesh>
            {[
              [-0.34, 0.34, -0.25, "#e6dcc8"],
              [0.32, 0.34, -0.25, "#d8f3dc"],
              [-0.34, 0.34, 0.28, "#d8f3dc"],
              [0.32, 0.34, 0.28, "#e6dcc8"],
              [0, 0.66, 0, "#fde68a"],
            ].map(([sx, sy, sz, col], idx) => (
              <mesh key={idx} position={[sx as number, sy as number, sz as number]} castShadow>
                <boxGeometry args={[0.56, 0.32, 0.44]} />
                <meshStandardMaterial color={col as string} roughness={0.85} />
              </mesh>
            ))}
          </group>
        ) : null}
      </group>

      {/* Wooden Parcel Signpost beside the entrance */}
      <group position={[-4.5, -0.1, FIELD_MAX_Z + 0.72]}>
        <mesh position={[-0.75, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 1.2, 6]} />
          <meshStandardMaterial color="#5e3c1f" roughness={0.92} />
        </mesh>
        <mesh position={[0.75, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 1.2, 6]} />
          <meshStandardMaterial color="#5e3c1f" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.88, 0]} castShadow>
          <boxGeometry args={[1.9, 0.52, 0.08]} />
          <meshStandardMaterial color="#1b4332" roughness={0.7} />
        </mesh>
      </group>

      {/* Hito 2 Verified GPS Beacon */}
      <GpsVerificationBeacon active={hitoStage >= 2} showLabels={showLabels} />

      {/* Hito 3 Consolidated Freight Truck (3-5 t Cocachacra -> Mollendo -> Arequipa) */}
      <ConsolidatedTruck visible={truckVisible} />
    </group>
  );
}
