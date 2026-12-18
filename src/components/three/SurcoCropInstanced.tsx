import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MAX_CAMPAIGN_DAYS, TOTAL_TILES, type SurcoRecord } from "../../../shared/domain";
import { tileGridToWorld } from "./fieldLayout";

interface SurcoCropInstancedProps {
  readonly surcos: readonly SurcoRecord[];
  readonly day: number;
  readonly weatherStress: boolean;
}

const PLANT_OFFSETS: readonly [number, number][] = [
  [-0.28, -0.28],
  [0, -0.28],
  [0.28, -0.28],
  [-0.28, 0],
  [0, 0],
  [0.28, 0],
  [-0.28, 0.28],
  [0, 0.28],
  [0.28, 0.28],
];

const MAX_PLANTS = TOTAL_TILES * PLANT_OFFSETS.length;

const COLOR_AJO_GREEN = new THREE.Color("#2f7e4f");
const COLOR_AJO_RIPE = new THREE.Color("#4f8f53");
const COLOR_ARROZ_GREEN = new THREE.Color("#3c965f");
const COLOR_ARROZ_RIPE = new THREE.Color("#d9a936");
const COLOR_MIXTA_GREEN = new THREE.Color("#367a42");
const COLOR_MIXTA_RIPE = new THREE.Color("#5d8f3c");
const COLOR_STRESSED_FOLIAGE = new THREE.Color("#b58939");

export function SurcoCropInstanced({
  surcos,
  day,
  weatherStress,
}: SurcoCropInstancedProps) {
  const ajoBladeRef = useRef<THREE.InstancedMesh>(null);
  const ajoBulbRef = useRef<THREE.InstancedMesh>(null);
  const arrozStalkRef = useRef<THREE.InstancedMesh>(null);
  const arrozPanicleRef = useRef<THREE.InstancedMesh>(null);
  const mixtaBushRef = useRef<THREE.InstancedMesh>(null);
  const mixtaFlowerRef = useRef<THREE.InstancedMesh>(null);
  const crateRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  // Only render living crops on adopted Surcos and the 30 Fondo de Respaldo Surcos
  const plantedSurcos = useMemo(
    () =>
      surcos.filter(
        (s) => (s.status === "ADOPTED" || s.status === "RESERVE") && s.crop !== null,
      ),
    [surcos],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    let ajoCount = 0;
    let bulbCount = 0;
    let arrozCount = 0;
    let panicleCount = 0;
    let mixtaCount = 0;
    let flowerCount = 0;
    let crateCount = 0;

    for (const s of plantedSurcos) {
      const [tx, , tz] = tileGridToWorld(s.rowIdx, s.colIdx);
      const effectiveDay = s.kind === "RESERVE" ? Math.max(day, 38) : day;
      const progress = Math.max(0, Math.min(1, effectiveDay / MAX_CAMPAIGN_DAYS));
      const growth = effectiveDay <= 4 ? 0.18 : 0.22 + Math.pow(progress, 0.78) * 0.92;
      const isRipe = effectiveDay >= 86;
      const isFlowering = effectiveDay >= 48 && effectiveDay <= 84;
      const isStressed = weatherStress && s.stressed;
      const phase = s.rowIdx * 0.85 + s.colIdx * 0.55;
      const swayZ = Math.sin(t * 2.1 + phase) * (0.04 + progress * 0.07);
      const swayX = Math.cos(t * 1.5 + phase) * (0.02 + progress * 0.03);

      const crop = s.crop!;

      for (let p = 0; p < PLANT_OFFSETS.length; p += 1) {
        const [ox, oz] = PLANT_OFFSETS[p]!;
        const variance = 0.86 + ((p * 29 + s.colIdx * 7) % 10) * 0.028;
        const h = growth * variance;
        const wx = tx + ox;
        const wz = tz + oz;

        if (crop === "AJO") {
          // Twin fanning garlic blade silhouette
          dummy.position.set(wx, 0.14 + 0.2 * h, wz);
          dummy.rotation.set(swayX, p * 0.6, swayZ + 0.08);
          dummy.scale.set(0.9, h, 0.9);
          dummy.updateMatrix();
          ajoBladeRef.current?.setMatrixAt(ajoCount, dummy.matrix);
          color.copy(
            isStressed
              ? COLOR_STRESSED_FOLIAGE
              : isRipe
                ? COLOR_AJO_RIPE
                : COLOR_AJO_GREEN,
          );
          ajoBladeRef.current?.setColorAt(ajoCount, color);
          ajoCount += 1;

          if (isRipe && p % 2 === 0) {
            dummy.position.set(wx, 0.15, wz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.setScalar(0.85 + progress * 0.25);
            dummy.updateMatrix();
            ajoBulbRef.current?.setMatrixAt(bulbCount, dummy.matrix);
            bulbCount += 1;
          }
        } else if (crop === "ARROZ") {
          // Dense multi-tiller rice stalks bending gently in breeze
          dummy.position.set(wx, 0.13 + 0.22 * h, wz);
          dummy.rotation.set(swayX, p * 0.5, swayZ + (isRipe ? 0.18 : 0.05));
          dummy.scale.set(1, h, 1);
          dummy.updateMatrix();
          arrozStalkRef.current?.setMatrixAt(arrozCount, dummy.matrix);
          color.copy(
            isStressed
              ? COLOR_STRESSED_FOLIAGE
              : isRipe
                ? COLOR_ARROZ_RIPE
                : COLOR_ARROZ_GREEN,
          );
          arrozStalkRef.current?.setColorAt(arrozCount, color);
          arrozCount += 1;

          if (isRipe) {
            dummy.position.set(wx + 0.04, 0.14 + 0.42 * h, wz);
            dummy.rotation.set(swayX, p * 0.4, -0.52 + swayZ);
            dummy.scale.setScalar(0.95);
            dummy.updateMatrix();
            arrozPanicleRef.current?.setMatrixAt(panicleCount, dummy.matrix);
            panicleCount += 1;
          }
        } else {
          // MIXTA: leafy potato mound foliage + mid-cycle white/violet blossoms
          dummy.position.set(wx, 0.14 + 0.1 * h, wz);
          dummy.rotation.set(swayX * 0.5, p * 0.9, swayZ * 0.5);
          const bushScale = Math.max(0.35, h * 0.92);
          dummy.scale.set(bushScale, bushScale * 0.85, bushScale);
          dummy.updateMatrix();
          mixtaBushRef.current?.setMatrixAt(mixtaCount, dummy.matrix);
          color.copy(
            isStressed
              ? COLOR_STRESSED_FOLIAGE
              : isRipe
                ? COLOR_MIXTA_RIPE
                : COLOR_MIXTA_GREEN,
          );
          mixtaBushRef.current?.setColorAt(mixtaCount, color);
          mixtaCount += 1;

          if (isFlowering && p % 3 === 0) {
            dummy.position.set(wx + 0.02, 0.16 + 0.21 * h, wz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.setScalar(0.9);
            dummy.updateMatrix();
            mixtaFlowerRef.current?.setMatrixAt(flowerCount, dummy.matrix);
            flowerCount += 1;
          }
        }
      }

      // Miniature wooden harvest crates at Day 96+ on adopted Surcos
      if (s.status === "ADOPTED" && effectiveDay >= 96) {
        dummy.position.set(tx - 0.34, 0.21, tz + 0.32);
        dummy.rotation.set(0, (s.colIdx % 3) * 0.12, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        crateRef.current?.setMatrixAt(crateCount, dummy.matrix);
        crateCount += 1;
      }
    }

    const sync = (mesh: THREE.InstancedMesh | null, count: number, hasColor: boolean) => {
      if (!mesh) return;
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (hasColor && mesh.instanceColor) {
        mesh.instanceColor.needsUpdate = true;
      }
    };

    sync(ajoBladeRef.current, ajoCount, true);
    sync(ajoBulbRef.current, bulbCount, false);
    sync(arrozStalkRef.current, arrozCount, true);
    sync(arrozPanicleRef.current, panicleCount, false);
    sync(mixtaBushRef.current, mixtaCount, true);
    sync(mixtaFlowerRef.current, flowerCount, false);
    sync(crateRef.current, crateCount, false);
  });

  return (
    <group>
      {/* Ajo Napurí narrow blades */}
      <instancedMesh ref={ajoBladeRef} args={[undefined, undefined, MAX_PLANTS]} castShadow>
        <coneGeometry args={[0.055, 0.44, 5]} />
        <meshStandardMaterial color="#ffffff" roughness={0.62} />
      </instancedMesh>

      {/* Ajo Napurí mature ivory-purple bulbs */}
      <instancedMesh ref={ajoBulbRef} args={[undefined, undefined, MAX_PLANTS]}>
        <sphereGeometry args={[0.058, 7, 7]} />
        <meshStandardMaterial color="#f5ece6" roughness={0.48} />
      </instancedMesh>

      {/* Arroz IR43 dense stalks */}
      <instancedMesh ref={arrozStalkRef} args={[undefined, undefined, MAX_PLANTS]} castShadow>
        <cylinderGeometry args={[0.022, 0.044, 0.46, 5]} />
        <meshStandardMaterial color="#ffffff" roughness={0.68} />
      </instancedMesh>

      {/* Arroz IR43 golden grain panicles */}
      <instancedMesh ref={arrozPanicleRef} args={[undefined, undefined, MAX_PLANTS]}>
        <capsuleGeometry args={[0.022, 0.11, 4, 6]} />
        <meshStandardMaterial color="#f5b82e" roughness={0.5} />
      </instancedMesh>

      {/* Canasta Mixta / Papa Única bushy canopies */}
      <instancedMesh ref={mixtaBushRef} args={[undefined, undefined, MAX_PLANTS]} castShadow>
        <dodecahedronGeometry args={[0.115, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={0.74} />
      </instancedMesh>

      {/* Mid-cycle potato blossoms */}
      <instancedMesh ref={mixtaFlowerRef} args={[undefined, undefined, MAX_PLANTS]}>
        <sphereGeometry args={[0.028, 6, 6]} />
        <meshStandardMaterial color="#f3e8ff" roughness={0.45} />
      </instancedMesh>

      {/* Harvest-ready wooden crates */}
      <instancedMesh ref={crateRef} args={[undefined, undefined, TOTAL_TILES]} castShadow>
        <boxGeometry args={[0.22, 0.16, 0.2]} />
        <meshStandardMaterial color="#b45309" roughness={0.82} />
      </instancedMesh>
    </group>
  );
}
