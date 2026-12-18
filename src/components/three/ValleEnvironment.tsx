import { useEffect, useMemo, useRef } from "react";
import { Sky } from "@react-three/drei";
import * as THREE from "three";
import { MAX_CAMPAIGN_DAYS } from "../../../shared/domain";
import { FIELD_DEPTH, FIELD_MAX_X, FIELD_MAX_Z, FIELD_MIN_X, FIELD_MIN_Z, FIELD_WIDTH } from "./fieldLayout";

interface ValleEnvironmentProps {
  readonly day: number;
  readonly weatherStress: boolean;
}

interface NeighborPlotSpec {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly color: string;
  readonly stripeColor: string;
  readonly isPilotSibling?: boolean;
}

const NEIGHBOR_PLOTS: readonly NeighborPlotSpec[] = [
  // Remaining 3 quadrants of Don Jesús Paredes' 0.5 ha Parcela Santa Rosa
  {
    x: FIELD_MAX_X + 13.4,
    z: 0,
    w: 22.8,
    d: FIELD_DEPTH + 0.6,
    color: "#3d5a34",
    stripeColor: "#2f4a27",
    isPilotSibling: true,
  },
  {
    x: 0,
    z: FIELD_MAX_Z + 12.6,
    w: FIELD_WIDTH + 0.6,
    d: 11.4,
    color: "#4a6638",
    stripeColor: "#385229",
    isPilotSibling: true,
  },
  {
    x: FIELD_MAX_X + 13.4,
    z: FIELD_MAX_Z + 12.6,
    w: 22.8,
    d: 11.4,
    color: "#526a3c",
    stripeColor: "#3d542b",
    isPilotSibling: true,
  },
  // Neighboring Valle de Tambo smallholder hectares (west, east, south)
  { x: FIELD_MIN_X - 15.5, z: -0.5, w: 22, d: 13, color: "#4f6d3a", stripeColor: "#3e592d" },
  { x: FIELD_MIN_X - 15.5, z: 16.5, w: 22, d: 16, color: "#685136", stripeColor: "#544029" },
  { x: FIELD_MIN_X - 39, z: 4, w: 22, d: 28, color: "#3d6138", stripeColor: "#2e4d2a" },
  { x: FIELD_MAX_X + 38, z: 0, w: 23, d: 14, color: "#63783b", stripeColor: "#4f632c" },
  { x: FIELD_MAX_X + 38, z: 16.5, w: 23, d: 15, color: "#5e4c36", stripeColor: "#4b3b29" },
  { x: -8, z: 32.5, w: 26, d: 15, color: "#466838", stripeColor: "#345229" },
  { x: 20, z: 32.5, w: 26, d: 15, color: "#6f7f3e", stripeColor: "#5a692f" },
  { x: -36, z: 32.5, w: 24, d: 15, color: "#5d4c37", stripeColor: "#4a3b29" },
  { x: 47, z: 32.5, w: 24, d: 15, color: "#3b5e36", stripeColor: "#2d4a29" },
  // Across the northern Río Tambo bank (north valley terrace before coastal cerros)
  { x: -24, z: -21.5, w: 28, d: 9.5, color: "#556c3b", stripeColor: "#43582d" },
  { x: 8, z: -21.5, w: 30, d: 9.5, color: "#6d593e", stripeColor: "#584630" },
  { x: 40, z: -21.5, w: 28, d: 9.5, color: "#446235", stripeColor: "#354f28" },
];

const WINDBREAK_TREES: readonly [number, number, number][] = [
  // Iconic Casuarina / Eucalyptus windbreak lining Río Tambo bank & parcel road
  [-24, -14.8, 1.15],
  [-20.5, -14.4, 0.95],
  [-17.2, -14.9, 1.22],
  [-14.1, -14.5, 1.05],
  [-9.5, -14.9, 1.12],
  [-5.8, -14.6, 0.92],
  [2.5, -14.8, 1.18],
  [6.4, -14.5, 1.0],
  [10.2, -14.9, 1.24],
  [14.0, -14.6, 1.06],
  [18.5, -14.9, 1.15],
  [23.2, -14.5, 0.98],
  [27.5, -14.8, 1.14],
  // West acequia line
  [FIELD_MIN_X - 2.6, -5.2, 1.08],
  [FIELD_MIN_X - 2.7, -1.6, 0.95],
  [FIELD_MIN_X - 2.5, 2.2, 1.14],
  [FIELD_MIN_X - 2.6, 5.4, 1.02],
  // East neighbor border
  [FIELD_MAX_X + 2.2, -4.6, 0.96],
  [FIELD_MAX_X + 2.3, 0.8, 1.12],
  [FIELD_MAX_X + 2.2, 5.1, 1.04],
  // South road shade trees
  [-15.5, FIELD_MAX_Z + 4.4, 1.1],
  [16.2, FIELD_MAX_Z + 4.5, 1.16],
  [28.5, FIELD_MAX_Z + 4.4, 1.02],
  [-28.0, FIELD_MAX_Z + 4.5, 1.08],
];

function buildCoastalCerrosGeometry(
  width: number,
  depth: number,
  seedOffset: number,
  heightScale: number,
): THREE.BufferGeometry {
  const segX = 76;
  const segZ = 22;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const lowColor = new THREE.Color("#9e7c58");
  const midColor = new THREE.Color("#8d5f40");
  const crestColor = new THREE.Color("#b4875e");
  const shadowColor = new THREE.Color("#6e4c34");
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Smooth fade to ground at front (z > 0) and far sides so hills blend naturally into valley
    const zNorm = (z + depth / 2) / depth; // 0 at back rim, 1 at valley floor edge
    const frontFade = Math.max(0, Math.min(1, 1 - Math.pow(zNorm, 1.55)));
    const edgeFade = Math.max(0.15, 1 - Math.pow(Math.abs(x) / (width * 0.54), 3));

    // Multi-frequency arid coastal mountain ridges (Lomas de Islay / Valle de Tambo rim)
    const ridge1 = Math.sin(x * 0.055 + seedOffset) * 0.55 + 0.55;
    const ridge2 = Math.cos(x * 0.115 - z * 0.07 + seedOffset * 1.7) * 0.35 + 0.35;
    const gully = Math.abs(Math.sin(x * 0.19 + z * 0.12 + seedOffset)) * 0.28;
    const micro = Math.sin(x * 0.42 + z * 0.33) * 0.06;

    const h = Math.max(
      0,
      (ridge1 * 0.65 + ridge2 * 0.45 - gully + micro) * frontFade * edgeFade * heightScale,
    );
    pos.setY(i, h);

    // Natural desert strata coloration
    const hRatio = Math.min(1, h / (heightScale * 0.85));
    if (hRatio < 0.25) {
      tmpColor.lerpColors(lowColor, midColor, hRatio / 0.25);
    } else if (hRatio < 0.72) {
      tmpColor.lerpColors(midColor, crestColor, (hRatio - 0.25) / 0.47);
    } else {
      tmpColor.lerpColors(crestColor, shadowColor, (hRatio - 0.72) / 0.28);
    }

    // Slight gully shading
    tmpColor.multiplyScalar(0.92 + (1 - gully) * 0.12);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function WindbreakTreesInstanced({ weatherStress }: { readonly weatherStress: boolean }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownLowRef = useRef<THREE.InstancedMesh>(null);
  const crownTopRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    WINDBREAK_TREES.forEach(([tx, tz, scale], idx) => {
      // Trunk
      dummy.position.set(tx, 0.85 * scale - 0.3, tz);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(idx, dummy.matrix);

      // Lower canopy
      dummy.position.set(tx, 2.05 * scale - 0.3, tz);
      dummy.scale.set(scale, scale * 1.15, scale);
      dummy.updateMatrix();
      crownLowRef.current?.setMatrixAt(idx, dummy.matrix);

      // Upper slender tip (Casuarina silhouette)
      dummy.position.set(tx, 3.05 * scale - 0.3, tz);
      dummy.scale.set(scale * 0.72, scale * 1.1, scale * 0.72);
      dummy.updateMatrix();
      crownTopRef.current?.setMatrixAt(idx, dummy.matrix);
    });

    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownLowRef.current) crownLowRef.current.instanceMatrix.needsUpdate = true;
    if (crownTopRef.current) crownTopRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, WINDBREAK_TREES.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 1.7, 6]} />
        <meshStandardMaterial color="#5c4330" roughness={0.95} />
      </instancedMesh>
      <instancedMesh
        ref={crownLowRef}
        args={[undefined, undefined, WINDBREAK_TREES.length]}
        castShadow
        receiveShadow
      >
        <coneGeometry args={[0.72, 1.9, 7]} />
        <meshStandardMaterial
          color={weatherStress ? "#4f6237" : "#2f5d3a"}
          roughness={0.88}
        />
      </instancedMesh>
      <instancedMesh
        ref={crownTopRef}
        args={[undefined, undefined, WINDBREAK_TREES.length]}
        castShadow
      >
        <coneGeometry args={[0.58, 1.6, 7]} />
        <meshStandardMaterial
          color={weatherStress ? "#5d6f40" : "#3a7045"}
          roughness={0.86}
        />
      </instancedMesh>
    </group>
  );
}

export function ValleEnvironment({ day, weatherStress }: ValleEnvironmentProps) {
  const progress = Math.max(0, Math.min(1, day / MAX_CAMPAIGN_DAYS));

  // Realistic daylight progression: morning planting -> midday valley sun -> warm golden harvest
  const sunPosition: [number, number, number] = useMemo(() => {
    const angle = 0.28 + progress * 0.44; // east to warm west afternoon
    const x = Math.cos(angle * Math.PI) * 32;
    const y = weatherStress ? 18 : 16 + Math.sin(progress * Math.PI) * 14;
    const z = 14 - progress * 6;
    return [x, y, z];
  }, [progress, weatherStress]);

  const skySunPosition: [number, number, number] = useMemo(
    () => [sunPosition[0] * 3, Math.max(8, sunPosition[1] * 2.4), -60],
    [sunPosition],
  );

  const fogColor = weatherStress
    ? "#c8a97e"
    : progress > 0.74
      ? "#d9ccb4"
      : "#c8dce6";

  const sunColor = weatherStress
    ? "#ffbe6b"
    : progress > 0.74
      ? "#ffd291"
      : "#fff7e8";

  const northCerrosGeo = useMemo(
    () => buildCoastalCerrosGeometry(210, 56, 1.3, 16.5),
    [],
  );
  const eastCerrosGeo = useMemo(
    () => buildCoastalCerrosGeometry(120, 44, 4.1, 13.0),
    [],
  );

  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fog attach="fog" args={[fogColor, 46, 128]} />

      <Sky
        distance={450000}
        sunPosition={skySunPosition}
        turbidity={weatherStress ? 10 : progress > 0.75 ? 6.5 : 3.2}
        rayleigh={weatherStress ? 2.6 : progress > 0.75 ? 1.8 : 0.9}
        mieCoefficient={weatherStress ? 0.015 : 0.004}
        mieDirectionalG={0.8}
      />

      <ambientLight intensity={weatherStress ? 0.58 : 0.68} color="#fff9ef" />
      <hemisphereLight
        args={[weatherStress ? "#f5d093" : "#cde8f7", "#4f4331", weatherStress ? 0.55 : 0.65]}
      />
      <directionalLight
        position={sunPosition}
        intensity={weatherStress ? 1.75 : 2.15}
        color={sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0004}
      />

      {/* Alluvial Valle de Tambo floor spanning hectares */}
      <mesh position={[0, -0.35, 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[210, 170]} />
        <meshStandardMaterial
          color={weatherStress ? "#7c6747" : "#6b5f42"}
          roughness={0.98}
        />
      </mesh>

      {/* Raised interactive quadrant terrace plinth */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <boxGeometry args={[FIELD_WIDTH + 1.4, 0.38, FIELD_DEPTH + 1.2]} />
        <meshStandardMaterial color={weatherStress ? "#5f4931" : "#493826"} roughness={0.96} />
      </mesh>

      {/* Surrounding neighbor parcels + remaining 3 quadrants of Don Jesús' 0.5 ha */}
      <group position={[0, -0.31, 0]}>
        {NEIGHBOR_PLOTS.map((plot, idx) => (
          <group key={idx} position={[plot.x, 0, plot.z]}>
            <mesh receiveShadow>
              <boxGeometry args={[plot.w, 0.1, plot.d]} />
              <meshStandardMaterial
                color={weatherStress ? "#73633e" : plot.color}
                roughness={0.95}
              />
            </mesh>
            {/* Subtle crop furrow rows on neighbor plots */}
            {[-0.32, -0.1, 0.12, 0.34].map((ratio, rIdx) => (
              <mesh
                key={rIdx}
                position={[0, 0.065, plot.d * ratio]}
                receiveShadow
              >
                <boxGeometry args={[plot.w - 0.8, 0.04, plot.d * 0.13]} />
                <meshStandardMaterial
                  color={weatherStress ? "#615133" : plot.stripeColor}
                  roughness={0.97}
                />
              </mesh>
            ))}
            {/* Corner wooden boundary posts on the 3 sibling quadrants of the 0.5 ha pilot */}
            {plot.isPilotSibling ? (
              <mesh position={[-plot.w / 2 + 0.35, 0.3, -plot.d / 2 + 0.35]} castShadow>
                <cylinderGeometry args={[0.06, 0.07, 0.65, 5]} />
                <meshStandardMaterial color="#8c6239" roughness={0.9} />
              </mesh>
            ) : null}
          </group>
        ))}
      </group>

      {/* Procedural coastal desert cerros (Lomas de Islay) behind Río Tambo */}
      <mesh
        geometry={northCerrosGeo}
        position={[4, -0.45, FIELD_MIN_Z - 46]}
        receiveShadow
      >
        <meshStandardMaterial vertexColors roughness={0.98} flatShading={false} />
      </mesh>

      {/* Eastern desert rim closing the valley horizon */}
      <mesh
        geometry={eastCerrosGeo}
        position={[76, -0.45, 8]}
        rotation={[0, -Math.PI / 2, 0]}
        receiveShadow
      >
        <meshStandardMaterial vertexColors roughness={0.98} flatShading={false} />
      </mesh>

      <WindbreakTreesInstanced weatherStress={weatherStress} />
    </>
  );
}
