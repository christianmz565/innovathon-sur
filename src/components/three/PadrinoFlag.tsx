import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { CropType, PadrinoType } from "../../../shared/domain";

interface PadrinoFlagProps {
  readonly position: [number, number, number];
  readonly code: string;
  readonly padrinoName: string;
  readonly padrinoType: PadrinoType;
  readonly crop: CropType;
  readonly isFreshAdoption: boolean;
  readonly showLabel: boolean;
  readonly stressed: boolean;
}

interface BurstParticle {
  readonly dirX: number;
  readonly dirZ: number;
  readonly speedY: number;
  readonly scale: number;
}

const BURST_PARTICLES: readonly BurstParticle[] = Array.from({ length: 10 }, (_, idx) => {
  const angle = (idx / 10) * Math.PI * 2;
  return {
    dirX: Math.cos(angle) * (0.42 + (idx % 3) * 0.12),
    dirZ: Math.sin(angle) * (0.42 + (idx % 3) * 0.12),
    speedY: 1.0 + (idx % 2) * 0.42,
    scale: 0.058 + (idx % 3) * 0.012,
  };
});

export function PadrinoFlag({
  position,
  code,
  padrinoName,
  padrinoType,
  crop,
  isFreshAdoption,
  showLabel,
  stressed,
}: PadrinoFlagProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pennantRef = useRef<THREE.Group>(null);
  const burstGroupRef = useRef<THREE.Group>(null);

  const animRef = useRef({
    y: isFreshAdoption ? 4.2 : 0,
    velocity: 0,
    elapsed: isFreshAdoption ? 0 : 99,
  });

  const flagColor = useMemo(() => {
    if (stressed) {
      return "#10b981";
    }
    return padrinoType === "B2B" ? "#d97706" : "#2d6a4f";
  }, [padrinoType, stressed]);

  const trimColor = padrinoType === "B2B" ? "#fef3c7" : "#d8f3dc";
  const phaseSeed = code.charCodeAt(code.length - 1);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const anim = animRef.current;
    anim.elapsed += dt;

    if (groupRef.current) {
      if (anim.y > 0.002 || Math.abs(anim.velocity) > 0.002) {
        const stiffness = 125;
        const damping = 12;
        const force = -stiffness * anim.y - damping * anim.velocity;
        anim.velocity += force * dt;
        anim.y += anim.velocity * dt;
        if (anim.y < 0) {
          anim.y = 0;
          anim.velocity = -anim.velocity * 0.35;
        }
        groupRef.current.position.y = anim.y;
      } else {
        groupRef.current.position.y = 0;
      }
    }

    if (pennantRef.current) {
      pennantRef.current.rotation.y =
        Math.sin(state.clock.elapsedTime * 3.1 + phaseSeed) * 0.14;
    }

    if (burstGroupRef.current) {
      const burstProgress = anim.elapsed;
      if (burstProgress < 1.2) {
        burstGroupRef.current.visible = true;
        burstGroupRef.current.children.forEach((child, idx) => {
          const spec = BURST_PARTICLES[idx];
          if (!spec) return;
          const t = burstProgress;
          child.position.set(
            spec.dirX * t * 1.35,
            Math.max(0.05, spec.speedY * t - 1.5 * t * t + 0.15),
            spec.dirZ * t * 1.35,
          );
          const fade = Math.max(0.001, 1 - t / 1.2);
          child.scale.setScalar(spec.scale * fade * 11);
        });
      } else {
        burstGroupRef.current.visible = false;
      }
    }
  });

  const cropShort = crop === "AJO" ? "Ajo" : crop === "ARROZ" ? "Arroz" : "Mixta";

  return (
    <group position={[position[0] + 0.3, 0.12, position[2] - 0.28]}>
      <group ref={groupRef}>
        {/* Wooden stake */}
        <mesh position={[0, 0.48, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.028, 0.96, 6]} />
          <meshStandardMaterial color="#5e3a1c" roughness={0.88} />
        </mesh>

        {/* Stake cap */}
        <mesh position={[0, 0.98, 0]} castShadow>
          <sphereGeometry args={[0.038, 8, 8]} />
          <meshStandardMaterial color={trimColor} roughness={0.45} />
        </mesh>

        {/* Waving pennant */}
        <group ref={pennantRef} position={[0, 0.78, 0]}>
          <mesh position={[0.21, 0, 0]} castShadow>
            <boxGeometry args={[0.42, 0.24, 0.024]} />
            <meshStandardMaterial color={flagColor} roughness={0.5} />
          </mesh>
          <mesh position={[0.03, 0, 0.002]}>
            <boxGeometry args={[0.05, 0.24, 0.03]} />
            <meshStandardMaterial color={trimColor} roughness={0.45} />
          </mesh>
        </group>

        {showLabel ? (
          <Html
            position={[0.08, 1.32, 0]}
            center
            zIndexRange={[10, 0]}
            style={{ pointerEvents: "none" }}
          >
            <div
              className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold transition-all ${
                isFreshAdoption
                  ? "border-amber-300 bg-[#151913]/95 text-amber-200"
                  : stressed
                    ? "border-emerald-300 bg-emerald-950/95 text-emerald-100"
                    : padrinoType === "B2B"
                      ? "border-amber-400/75 bg-[#151913]/92 text-[#f8f4ea]"
                      : "border-emerald-400/65 bg-[#1b4332]/92 text-[#f8f4ea]"
              }`}
            >
              <span className="mr-1 font-mono text-[9px] opacity-80">{code}</span>
              <span>{padrinoName}</span>
              <span className="ml-1 rounded bg-white/15 px-1 text-[8px] uppercase">
                {cropShort}
              </span>
            </div>
          </Html>
        ) : null}
      </group>

      {/* Golden adoption sparkle burst */}
      <group ref={burstGroupRef} visible={isFreshAdoption}>
        {BURST_PARTICLES.map((_, idx) => (
          <mesh key={idx}>
            <dodecahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#fbbf24" : "#34d399"}
              emissive={idx % 2 === 0 ? "#f59e0b" : "#10b981"}
              emissiveIntensity={0.95}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
