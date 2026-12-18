import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  ACEQUIA_DIVIDER_X,
  FIELD_DEPTH,
  FIELD_MIN_Z,
} from "./fieldLayout";

interface RioTamboSystemProps {
  readonly weatherStress: boolean;
}

function WaterStreak({
  initialX,
  z,
  halfSpan,
  speed,
}: {
  readonly initialX: number;
  readonly z: number;
  readonly halfSpan: number;
  readonly speed: number;
}) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!ref.current) {
      return;
    }
    ref.current.position.x += delta * speed;
    if (ref.current.position.x > halfSpan) {
      ref.current.position.x = -halfSpan;
    }
  });

  return (
    <mesh ref={ref} position={[initialX, 0.04, z]}>
      <boxGeometry args={[2.6, 0.015, 0.14]} />
      <meshBasicMaterial color="#e0f7fa" transparent opacity={0.45} />
    </mesh>
  );
}

function AcequiaPulse({
  x,
  initialZ,
  minZ,
  maxZ,
}: {
  readonly x: number;
  readonly initialZ: number;
  readonly minZ: number;
  readonly maxZ: number;
}) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!ref.current) {
      return;
    }
    ref.current.position.z += delta * 1.45;
    if (ref.current.position.z > maxZ) {
      ref.current.position.z = minZ;
    }
  });

  return (
    <mesh ref={ref} position={[x, 0.06, initialZ]}>
      <boxGeometry args={[0.09, 0.015, 0.85]} />
      <meshBasicMaterial color="#bae6fd" transparent opacity={0.55} />
    </mesh>
  );
}

export function RioTamboSystem({ weatherStress }: RioTamboSystemProps) {
  const riverSurfaceRef = useRef<THREE.Mesh>(null);
  const riverZ = FIELD_MIN_Z - 5.2;
  const riverLength = 156;
  const acequiaLength = FIELD_DEPTH + 4.2;
  const acequiaCenterZ = -1.2;

  useFrame((state) => {
    if (!riverSurfaceRef.current) {
      return;
    }
    const baseY = weatherStress ? -0.18 : -0.05;
    riverSurfaceRef.current.position.y =
      baseY + Math.sin(state.clock.elapsedTime * 2.1) * 0.016;
  });

  const waterColor = weatherStress ? "#846d49" : "#0e95a3";
  const waterEmissive = weatherStress ? "#3b2f1d" : "#074b5c";

  return (
    <group>
      {/* Main Río Tambo Channel along northern edge */}
      <group position={[0, 0, riverZ]}>
        {/* Cobble riverbanks */}
        <mesh position={[0, -0.12, -2.55]} receiveShadow>
          <boxGeometry args={[riverLength, 0.45, 1.35]} />
          <meshStandardMaterial color="#877867" roughness={0.94} />
        </mesh>
        <mesh position={[0, -0.12, 2.55]} receiveShadow>
          <boxGeometry args={[riverLength, 0.45, 1.25]} />
          <meshStandardMaterial color="#7d6f5e" roughness={0.94} />
        </mesh>

        {/* Riverbed bottom */}
        <mesh position={[0, -0.34, 0]} receiveShadow>
          <boxGeometry args={[riverLength, 0.12, 4.4]} />
          <meshStandardMaterial color="#4e4437" roughness={0.98} />
        </mesh>

        {/* Flowing Río Tambo water */}
        <mesh ref={riverSurfaceRef} position={[0, -0.05, 0]} receiveShadow>
          <boxGeometry args={[riverLength, 0.18, 4.1]} />
          <meshStandardMaterial
            color={waterColor}
            emissive={waterEmissive}
            emissiveIntensity={0.22}
            roughness={weatherStress ? 0.55 : 0.18}
            metalness={weatherStress ? 0.08 : 0.25}
          />
        </mesh>

        {/* Flowing surface current streaks */}
        {[-36, -21, -8, 6, 19, 34, 48].map((sx, idx) => (
          <WaterStreak
            key={idx}
            initialX={sx}
            z={idx % 2 === 0 ? -0.85 : 0.85}
            halfSpan={64}
            speed={weatherStress ? 0.85 : 2.2}
          />
        ))}
      </group>

      {/* Concrete Bocatoma / Compuerta Intake Gate connecting Río Tambo -> Acequia Madre */}
      <group position={[ACEQUIA_DIVIDER_X.westMother, 0, FIELD_MIN_Z - 2.3]}>
        {/* Concrete piers */}
        <mesh position={[-0.62, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.82, 1.65]} />
          <meshStandardMaterial color="#a6a198" roughness={0.88} />
        </mesh>
        <mesh position={[0.62, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.82, 1.65]} />
          <meshStandardMaterial color="#a6a198" roughness={0.88} />
        </mesh>
        {/* Crossbeam & steel sluice gate plate */}
        <mesh position={[0, 0.58, 0]} castShadow>
          <boxGeometry args={[1.55, 0.16, 0.34]} />
          <meshStandardMaterial color="#8d887f" roughness={0.85} />
        </mesh>
        <mesh position={[0, weatherStress ? 0.06 : 0.28, 0]} castShadow>
          <boxGeometry args={[0.98, 0.55, 0.08]} />
          <meshStandardMaterial color="#3c464a" metalness={0.55} roughness={0.45} />
        </mesh>
        {/* Sluice wheel spindle */}
        <mesh position={[0, 0.86, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.48, 8]} />
          <meshStandardMaterial color="#333c40" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.2, 0.032, 8, 16]} />
          <meshStandardMaterial color="#c85a28" metalness={0.35} roughness={0.45} />
        </mesh>
      </group>

      {/* Primary Acequia Madre running along west side of the 30-Surco Fondo de Respaldo */}
      <group position={[ACEQUIA_DIVIDER_X.westMother, 0, acequiaCenterZ]}>
        {/* Concrete canal curb walls */}
        <mesh position={[-0.46, 0.02, 0]} receiveShadow>
          <boxGeometry args={[0.14, 0.26, acequiaLength]} />
          <meshStandardMaterial color="#968f84" roughness={0.9} />
        </mesh>
        <mesh position={[0.46, 0.02, 0]} receiveShadow>
          <boxGeometry args={[0.14, 0.26, acequiaLength]} />
          <meshStandardMaterial color="#968f84" roughness={0.9} />
        </mesh>
        {/* Flowing acequia water */}
        <mesh position={[0, weatherStress ? -0.04 : 0.01, 0]} receiveShadow>
          <boxGeometry args={[0.78, 0.12, acequiaLength - 0.1]} />
          <meshStandardMaterial
            color={waterColor}
            emissive={waterEmissive}
            emissiveIntensity={0.2}
            roughness={0.2}
            metalness={0.22}
          />
        </mesh>
        {[-5.5, -1.8, 2.0, 5.2].map((pz, idx) => (
          <AcequiaPulse
            key={idx}
            x={0}
            initialZ={pz}
            minZ={-acequiaLength / 2 + 0.6}
            maxZ={acequiaLength / 2 - 0.6}
          />
        ))}
      </group>

      {/* Lateral Feeder Acequia #1 (between Reserve 15% and Sector A Ajo) */}
      <mesh
        position={[ACEQUIA_DIVIDER_X.betweenReserveAndAjo, -0.01, -0.5]}
        receiveShadow
      >
        <boxGeometry args={[0.24, 0.08, FIELD_DEPTH + 2.2]} />
        <meshStandardMaterial
          color={weatherStress ? "#7c6848" : "#1291a3"}
          roughness={0.26}
          metalness={0.2}
        />
      </mesh>

      {/* Lateral Feeder Acequia #2 (between Sector A Ajo and Sector B Arroz pozas) */}
      <mesh
        position={[ACEQUIA_DIVIDER_X.betweenAjoAndArroz, -0.01, -0.5]}
        receiveShadow
      >
        <boxGeometry args={[0.24, 0.08, FIELD_DEPTH + 2.2]} />
        <meshStandardMaterial
          color={weatherStress ? "#7c6848" : "#1291a3"}
          roughness={0.26}
          metalness={0.2}
        />
      </mesh>

      {/* Earthen Footpath Bordo (between Sector B Arroz and Sector C Mixta) */}
      <mesh
        position={[ACEQUIA_DIVIDER_X.betweenArrozAndMixta, 0.02, 0]}
        receiveShadow
      >
        <boxGeometry args={[0.28, 0.12, FIELD_DEPTH + 0.4]} />
        <meshStandardMaterial color="#836c4e" roughness={0.96} />
      </mesh>
    </group>
  );
}
