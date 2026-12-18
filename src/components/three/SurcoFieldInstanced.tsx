import { useEffect, useMemo, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { TOTAL_TILES, type SurcoRecord } from "../../../shared/domain";
import { TILE_SIZE, tileGridToWorld } from "./fieldLayout";

interface SurcoFieldInstancedProps {
  readonly surcos: readonly SurcoRecord[];
  readonly day: number;
  readonly weatherStress: boolean;
  readonly selectedSurcoCode: string | null;
  readonly hoveredSurcoCode: string | null;
  readonly onHoverSurco: (surco: SurcoRecord | null) => void;
  readonly onSelectSurco: (surco: SurcoRecord) => void;
}

const COLOR_RESERVE_IDLE = new THREE.Color("#2b4f33");
const COLOR_RESERVE_ACTIVE = new THREE.Color("#1f6b47");
const COLOR_STRESSED = new THREE.Color("#9c6326");
const COLOR_ADOPTED_AJO = new THREE.Color("#473322");
const COLOR_ADOPTED_ARROZ = new THREE.Color("#3b3528");
const COLOR_ADOPTED_MIXTA = new THREE.Color("#422f20");
const COLOR_OPEN_AJO = new THREE.Color("#6b5139");
const COLOR_OPEN_ARROZ = new THREE.Color("#5b523e");
const COLOR_OPEN_MIXTA = new THREE.Color("#634c37");
const COLOR_HOVER_TINT = new THREE.Color("#856847");

const COLOR_RIDGE_RESERVE = new THREE.Color("#35613d");
const COLOR_RIDGE_STRESSED = new THREE.Color("#b8782e");
const COLOR_RIDGE_ADOPTED = new THREE.Color("#543d29");
const COLOR_RIDGE_OPEN = new THREE.Color("#7a5e44");

export function SurcoFieldInstanced({
  surcos,
  day,
  weatherStress,
  selectedSurcoCode,
  hoveredSurcoCode,
  onHoverSurco,
  onSelectSurco,
}: SurcoFieldInstancedProps) {
  const baseMeshRef = useRef<THREE.InstancedMesh>(null);
  const ridgeMeshRef = useRef<THREE.InstancedMesh>(null);
  const pozaBundRef = useRef<THREE.InstancedMesh>(null);
  const pozaWaterRef = useRef<THREE.InstancedMesh>(null);

  const arrozTiles = useMemo(
    () =>
      surcos.filter(
        (s) =>
          s.zoneCrop === "ARROZ" &&
          (s.crop === null || s.crop === "ARROZ"),
      ),
    [surcos],
  );

  const ridgedTiles = useMemo(
    () =>
      surcos.filter(
        (s) =>
          !(
            s.zoneCrop === "ARROZ" &&
            (s.crop === null || s.crop === "ARROZ")
          ),
      ),
    [surcos],
  );

  // Update 200 base tile matrices & semantic colors
  useEffect(() => {
    const mesh = baseMeshRef.current;
    if (!mesh) {
      return;
    }

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < surcos.length; i += 1) {
      const s = surcos[i]!;
      const [x, , z] = tileGridToWorld(s.rowIdx, s.colIdx);
      const isSelected = s.code === selectedSurcoCode;
      const isHovered = s.code === hoveredSurcoCode;
      const isStressed = weatherStress && s.stressed;
      const yLift = isSelected ? 0.08 : isHovered ? 0.04 : 0;

      dummy.position.set(x, 0.04 + yLift, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      if (s.kind === "RESERVE") {
        color.copy(weatherStress ? COLOR_RESERVE_ACTIVE : COLOR_RESERVE_IDLE);
      } else if (isStressed) {
        color.copy(COLOR_STRESSED);
      } else if (s.status === "ADOPTED") {
        const crop = s.crop ?? s.zoneCrop;
        color.copy(
          crop === "ARROZ"
            ? COLOR_ADOPTED_ARROZ
            : crop === "MIXTA"
              ? COLOR_ADOPTED_MIXTA
              : COLOR_ADOPTED_AJO,
        );
      } else if (isHovered) {
        color.copy(COLOR_HOVER_TINT);
      } else {
        color.copy(
          s.zoneCrop === "ARROZ"
            ? COLOR_OPEN_ARROZ
            : s.zoneCrop === "MIXTA"
              ? COLOR_OPEN_MIXTA
              : COLOR_OPEN_AJO,
        );
      }
      mesh.setColorAt(i, color);
    }

    mesh.count = surcos.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    mesh.computeBoundingSphere();
  }, [hoveredSurcoCode, selectedSurcoCode, surcos, weatherStress]);

  // Update 3 parallel furrow ridges (camellones) on Ajo, Mixta & Reserve tiles
  useEffect(() => {
    const mesh = ridgeMeshRef.current;
    if (!mesh) {
      return;
    }

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const ridgeOffsets = [-0.28, 0, 0.28] as const;
    let cursor = 0;

    for (const s of ridgedTiles) {
      const [x, , z] = tileGridToWorld(s.rowIdx, s.colIdx);
      const isSelected = s.code === selectedSurcoCode;
      const isHovered = s.code === hoveredSurcoCode;
      const isStressed = weatherStress && s.stressed;
      const yLift = isSelected ? 0.08 : isHovered ? 0.04 : 0;
      const isMixta = (s.crop ?? s.zoneCrop) === "MIXTA";

      if (s.kind === "RESERVE") {
        color.copy(COLOR_RIDGE_RESERVE);
      } else if (isStressed) {
        color.copy(COLOR_RIDGE_STRESSED);
      } else if (s.status === "ADOPTED") {
        color.copy(COLOR_RIDGE_ADOPTED);
      } else {
        color.copy(COLOR_RIDGE_OPEN);
      }

      for (const rz of ridgeOffsets) {
        dummy.position.set(x, 0.115 + yLift, z + rz);
        dummy.rotation.set(0, 0, 0);
        // Mixta potato hills are slightly taller/wider than Ajo camellones
        dummy.scale.set(1, isMixta ? 1.35 : 1, isMixta ? 1.15 : 0.92);
        dummy.updateMatrix();
        mesh.setMatrixAt(cursor, dummy.matrix);
        mesh.setColorAt(cursor, color);
        cursor += 1;
      }
    }

    mesh.count = cursor;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    mesh.computeBoundingSphere();
  }, [hoveredSurcoCode, ridgedTiles, selectedSurcoCode, weatherStress]);

  // Update sunken Arroz IR43 poza perimeter bunds & reflective shallow water
  useEffect(() => {
    const bundMesh = pozaBundRef.current;
    const waterMesh = pozaWaterRef.current;
    if (!bundMesh || !waterMesh) {
      return;
    }

    const dummy = new THREE.Object3D();
    const waterColor = new THREE.Color();
    const isDrained = day >= 88;
    const half = TILE_SIZE / 2 - 0.04;
    let bundIdx = 0;

    for (let i = 0; i < arrozTiles.length; i += 1) {
      const s = arrozTiles[i]!;
      const [x, , z] = tileGridToWorld(s.rowIdx, s.colIdx);
      const isSelected = s.code === selectedSurcoCode;
      const isHovered = s.code === hoveredSurcoCode;
      const isStressed = weatherStress && s.stressed;
      const yLift = isSelected ? 0.08 : isHovered ? 0.04 : 0;

      // 4 earthen bund walls around each rice poza
      const walls: readonly [number, number, number, number][] = [
        [x, z - half, TILE_SIZE - 0.02, 0.08],
        [x, z + half, TILE_SIZE - 0.02, 0.08],
        [x - half, z, 0.08, TILE_SIZE - 0.12],
        [x + half, z, 0.08, TILE_SIZE - 0.12],
      ];
      for (const [wx, wz, sx, sz] of walls) {
        dummy.position.set(wx, 0.12 + yLift, wz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sx, 1, sz);
        dummy.updateMatrix();
        bundMesh.setMatrixAt(bundIdx, dummy.matrix);
        bundIdx += 1;
      }

      // Shallow shimmering irrigation water (drains smoothly after Day 88 for harvest)
      const hasWater = !isDrained && !isStressed;
      dummy.position.set(x, hasWater ? 0.112 + yLift : -2, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(hasWater ? 1 : 0.001, 1, hasWater ? 1 : 0.001);
      dummy.updateMatrix();
      waterMesh.setMatrixAt(i, dummy.matrix);

      waterColor.set(
        weatherStress
          ? "#7c8c6e"
          : s.status === "ADOPTED"
            ? "#2d8d94"
            : "#3fa2ad",
      );
      waterMesh.setColorAt(i, waterColor);
    }

    bundMesh.count = bundIdx;
    bundMesh.instanceMatrix.needsUpdate = true;
    bundMesh.computeBoundingSphere();

    waterMesh.count = arrozTiles.length;
    waterMesh.instanceMatrix.needsUpdate = true;
    if (waterMesh.instanceColor) {
      waterMesh.instanceColor.needsUpdate = true;
    }
    waterMesh.computeBoundingSphere();
  }, [arrozTiles, day, hoveredSurcoCode, selectedSurcoCode, weatherStress]);

  const selectedSurco = useMemo(
    () => (selectedSurcoCode ? surcos.find((s) => s.code === selectedSurcoCode) ?? null : null),
    [selectedSurcoCode, surcos],
  );
  const hoveredSurco = useMemo(
    () => (hoveredSurcoCode ? surcos.find((s) => s.code === hoveredSurcoCode) ?? null : null),
    [hoveredSurcoCode, surcos],
  );
  const stressedSurcos = useMemo(
    () => (weatherStress ? surcos.filter((s) => s.status === "ADOPTED" && s.stressed) : []),
    [surcos, weatherStress],
  );

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (typeof event.instanceId !== "number") {
      return;
    }
    const target = surcos[event.instanceId];
    if (target) {
      onSelectSurco(target);
    }
  };

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (typeof event.instanceId !== "number") {
      return;
    }
    const target = surcos[event.instanceId];
    if (target && target.code !== hoveredSurcoCode) {
      onHoverSurco(target);
      document.body.style.cursor = "pointer";
    }
  };

  const handlePointerOut = () => {
    onHoverSurco(null);
    document.body.style.cursor = "auto";
  };

  return (
    <group>
      {/* 200 interactive soil tiles */}
      <instancedMesh
        ref={baseMeshRef}
        args={[undefined, undefined, TOTAL_TILES]}
        receiveShadow
        castShadow
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
      >
        <boxGeometry args={[TILE_SIZE, 0.12, TILE_SIZE]} />
        <meshStandardMaterial color="#ffffff" roughness={0.92} />
      </instancedMesh>

      {/* Furrow ridges for Ajo, Mixta, and Reserve */}
      <instancedMesh
        ref={ridgeMeshRef}
        args={[undefined, undefined, TOTAL_TILES * 3]}
        receiveShadow
      >
        <boxGeometry args={[TILE_SIZE - 0.12, 0.048, 0.17]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} />
      </instancedMesh>

      {/* Arroz IR43 sunken poza earthen bund walls */}
      <instancedMesh
        ref={pozaBundRef}
        args={[undefined, undefined, TOTAL_TILES * 4]}
        receiveShadow
      >
        <boxGeometry args={[1, 0.07, 1]} />
        <meshStandardMaterial color="#715a41" roughness={0.95} />
      </instancedMesh>

      {/* Arroz IR43 shimmering irrigation water sheets */}
      <instancedMesh
        ref={pozaWaterRef}
        args={[undefined, undefined, TOTAL_TILES]}
        receiveShadow
      >
        <boxGeometry args={[TILE_SIZE - 0.18, 0.02, TILE_SIZE - 0.18]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.14}
          metalness={0.32}
          transparent
          opacity={0.78}
        />
      </instancedMesh>

      {/* Selected Surco golden highlight frame */}
      {selectedSurco ? (() => {
        const [sx, , sz] = tileGridToWorld(selectedSurco.rowIdx, selectedSurco.colIdx);
        return (
          <mesh position={[sx, 0.21, sz]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
            <ringGeometry args={[TILE_SIZE * 0.52, TILE_SIZE * 0.62, 4]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.96} />
          </mesh>
        );
      })() : null}

      {/* Hovered Surco crisp light frame */}
      {hoveredSurco && hoveredSurco.code !== selectedSurcoCode ? (() => {
        const [hx, , hz] = tileGridToWorld(hoveredSurco.rowIdx, hoveredSurco.colIdx);
        return (
          <mesh position={[hx, 0.17, hz]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
            <ringGeometry args={[TILE_SIZE * 0.5, TILE_SIZE * 0.58, 4]} />
            <meshBasicMaterial color="#f8f4ea" transparent opacity={0.85} />
          </mesh>
        );
      })() : null}

      {/* Emerald Fondo de Respaldo protection rings on stressed Surcos */}
      {stressedSurcos.map((s) => {
        const [sx, , sz] = tileGridToWorld(s.rowIdx, s.colIdx);
        return (
          <mesh key={s.code} position={[sx, 0.16, sz]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.38, 0.5, 24]} />
            <meshBasicMaterial color="#34d399" transparent opacity={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}
