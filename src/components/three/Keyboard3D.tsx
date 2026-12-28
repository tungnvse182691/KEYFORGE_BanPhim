import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import * as T from "three";

import type { StudioConfig } from "../../lib/studio";
import { layouts, type Key } from "../../lib/layouts";
export { layouts };
const orange = "#ed500b";
const defaultKeys = ["#eee5d3", "#353432", orange] as const;
function texture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function legends(keys: Key[], palette: StudioConfig["keys"]) {
  return texture(2048, 2240, (ctx) => {
    for (const { index, label, shade, w } of keys) {
      const color = palette[shade];
      ctx.save();
      ctx.translate((index % 8) * 256 + 128, Math.floor(index / 8) * 160 + 80);
      ctx.fillStyle = color;
      ctx.fillRect(-128, -80, 256, 160);
      ctx.scale(224 / (w - 0.08), 128 / 0.92);
      ctx.fillStyle = new T.Color(color).g > 0.32 ? "#23221f" : "#fff8e9";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const size = label.length > 1 ? (w === 1 ? 0.19 : 0.245) : 0.36;
      ctx.scale(0.01, 0.01);
      ctx.font = "bold " + size * 100 + "px Arial";
      ctx.fillText(label, 0, 1, (w - 0.38) * 100);
      ctx.restore();
    }
  });
}

// Each ring describes a horizontal cross-section of the tapered PBT shell.
function capGeometry(w: number, group: Key[]) {
  const pos: number[] = [],
    uv: number[] = [],
    faces: number[] = [],
    colors: number[] = [];
  const steps = 5,
    stride = 4 * (steps + 1);
  const rings = [
    [0, 0.025, 0.092, 0.36],
    [0.028, 0, 0.095, 0.57],
    [0.075, 0, 0.095, 0.72],
    [0.416, 0.078, 0.095, 0.7],
    [0.462, 0.092, 0.092, 0.98],
    [0.485, 0.112, 0.085, 1],
    [0.492, 0.14, 0.075, 1],
    [0.473, 0.22, 0.06, 1],
    [0.459, 0.33, 0.04, 1],
  ];
  rings.forEach(([height, inset, radius, light], ring) => {
    for (let corner = 0; corner < 4; corner++) {
      for (let j = 0; j <= steps; j++) {
        const angle = ((corner + j / steps) * Math.PI) / 2;
        const x =
          (corner === 0 || corner === 3 ? 1 : -1) *
            ((w - 0.08) / 2 - inset - radius) +
          radius * Math.cos(angle);
        const z =
          (corner < 2 ? 1 : -1) * (0.46 - inset - radius) +
          radius * Math.sin(angle);
        const i = pos.length / 3;
        pos.push(x, height, z);
        uv.push(
          (128 + (224 * x) / (w - 0.08)) / 2048,
          -(80 + (128 * z) / 0.92) / 2240,
        );
        colors.push(light, light, light);
        if (ring) {
          const next = ring * stride + ((i + 1) % stride);
          faces.push(i - stride, i, next, i - stride, next, next - stride);
        }
      }
    }
  });
  const top = (rings.length - 1) * stride;
  for (let j = 1; j < stride - 1; j++) faces.push(top, top + j + 1, top + j);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const offsets = group.flatMap((k) => [
    (k.index % 8) / 8,
    1 - (Math.floor(k.index / 8) * 160) / 2240,
  ]);
  geometry.setAttribute(
    "legendOffset",
    new T.InstancedBufferAttribute(new Float32Array(offsets), 2),
  );
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

const patchUV: T.MeshStandardMaterial["onBeforeCompile"] = (shader) => {
  shader.vertexShader =
    "attribute vec2 legendOffset;\n" +
    shader.vertexShader.replace(
      "#include <uv_vertex>",
      "#include <uv_vertex>\nvMapUv += legendOffset;",
    );
};
function Batch({
  group,
  y,
  children,
}: {
  group: Key[];
  y: number;
  children: React.ReactNode;
}) {
  const ref = useRef<T.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const m = new T.Matrix4();
    group.forEach(({ x, z, tall }, i) =>
      ref.current.setMatrixAt(
        i,
        m.makeScale(1, 1, tall && y === 0.438 ? 2.08 : 1).setPosition(x, y, z),
      ),
    );
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [group, y]);
  return (
    <instancedMesh
      args={[undefined, undefined, group.length]}
      ref={ref}
      castShadow
      receiveShadow
    >
      {children}
    </instancedMesh>
  );
}

function circuit() {
  return texture(1536, 640, (ctx) => {
    ctx.fillStyle = "#096138";
    ctx.fillRect(0, 0, 1536, 640);
    for (let i = 0; i < 72; i++) {
      const x = (i * 179) % 1450,
        y = i * 9;
      ctx.strokeStyle = "#6aab66";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 34, y - 34);
      ctx.lineTo(1536, y - 34);
      ctx.stroke();
      ctx.fillStyle = "#e6b45e";
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function Dial() {
  const ridges = useRef<T.InstancedMesh>(null!);
  useLayoutEffect(() => {
    for (let i = 0; i < 56; i++) {
      const a = (i * Math.PI) / 28;
      ridges.current.setMatrixAt(
        i,
        new T.Matrix4()
          .makeRotationY(a)
          .setPosition(0.422 * Math.sin(a), 0, 0.422 * Math.cos(a)),
      );
    }
    ridges.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group position={[7.57, 0.65, -2.6]}>
      <mesh>
        <cylinderGeometry args={[0.42, 0.42, 0.66, 64]} />
        <meshStandardMaterial
          color="#333231"
          metalness={0.82}
          roughness={0.3}
        />
      </mesh>
      <instancedMesh args={[undefined, undefined, 56]} ref={ridges}>
        <boxGeometry args={[0.022, 0.56, 0.022]} />
        <meshStandardMaterial
          color="#79746d"
          metalness={0.78}
          roughness={0.36}
        />
      </instancedMesh>
      <mesh position-y={0.33}>
        <cylinderGeometry args={[0.405, 0.425, 0.04, 64]} />
        <meshStandardMaterial
          color="#d1c7b4"
          metalness={0.85}
          roughness={0.3}
        />
      </mesh>
      <mesh position-y={0.35}>
        <cylinderGeometry args={[0.378, 0.378, 0.02, 64]} />
        <meshStandardMaterial color="#373633" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.362, -0.266]}>
        <boxGeometry args={[0.045, 0.008, 0.167]} />
        <meshBasicMaterial color={orange} />
      </mesh>
    </group>
  );
}

function frame(width: number, depth: number, holes: Key[] | null) {
  const rect = (x: number, z: number, w: number, d: number) => {
    const p = new T.Shape();
    p.moveTo(x - w / 2, z - d / 2);
    p.lineTo(x + w / 2, z - d / 2);
    p.lineTo(x + w / 2, z + d / 2);
    p.lineTo(x - w / 2, z + d / 2);
    p.closePath();
    return p;
  };
  const shape = rect(0, 0, width, depth);
  shape.holes.push(
    ...(holes
      ? holes.map(({ x, z }) => rect(x, -z, 0.73, 0.73))
      : [rect(0, 0, width - 0.58, depth - 0.58)]),
  );
  return shape;
}

const plateOptions = { depth: 0.125, bevelEnabled: false };
const bezelOptions = {
  depth: 0.78,
  bevelThickness: 0.03,
  bevelSize: 0.025,
  bevelSegments: 2,
};

function TouchStrip({ width, volume }: { width: number; volume: number }) {
  const length = width * 0.72;
  return (
    <group>
      <RoundedBox args={[length + 0.42, 0.19, 0.72]} radius={0.09}>
        <meshStandardMaterial
          color="#141416"
          metalness={0.35}
          roughness={0.12}
        />
      </RoundedBox>
      <mesh position-y={0.101}>
        <boxGeometry args={[length, 0.012, 0.055]} />
        <meshBasicMaterial color="#707071" />
      </mesh>
      <mesh position={[((volume / 100 - 1) * length) / 2, 0.113, 0]}>
        <boxGeometry
          args={[Math.max(0.001, (length * volume) / 100), 0.018, 0.075]}
        />
        <meshBasicMaterial color="#ff5b13" toneMapped={false} />
      </mesh>
      <mesh position={[(volume / 100 - 0.5) * length, 0.13, 0]}>
        <sphereGeometry args={[0.18, 24, 16]} />
        <meshBasicMaterial color="#ff5910" toneMapped={false} />
      </mesh>
    </group>
  );
}
function Screen({ volume }: { volume: number }) {
  const map = useMemo(
    () =>
      texture(512, 192, (c) => {
        c.fillStyle = "#080c10";
        c.fillRect(0, 0, 512, 192);
        c.fillStyle = "#ff702d";
        c.font = "bold 54px Arial";
        c.fillText("KEYFORGE", 22, 65);
        c.fillStyle = "#fff";
        c.font = "bold 66px Arial";
        c.fillText(volume + "%", 108, 158);
        c.font = "bold 45px Arial";
        c.fillText("92%", 363, 153);
        c.fillStyle = "#94e2ab";
        c.fillRect(368, 29, 108, 32);
        c.fillStyle = "#fff";
        c.beginPath();
        c.moveTo(24, 113);
        c.lineTo(43, 113);
        c.lineTo(68, 92);
        c.lineTo(68, 159);
        c.lineTo(43, 138);
        c.lineTo(24, 138);
        c.fill();
        c.strokeStyle = "#fff";
        c.lineWidth = 7;
        c.beginPath();
        c.arc(62, 125, 31, -0.8, 0.8);
        c.stroke();
      }),
    [volume],
  );
  useLayoutEffect(() => () => map.dispose(), [map]);
  return (
    <group rotation-x={0.24}>
      <RoundedBox args={[4.18, 0.25, 1.62]} radius={0.12}>
        <meshStandardMaterial color="#111215" roughness={0.12} />
      </RoundedBox>
      <mesh rotation-x={-Math.PI / 2} position-y={0.13}>
        <planeGeometry args={[3.98, 1.47]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
    </group>
  );
}
// Project the grain along the board instead of following the bevel UVs.
const woodUV: T.MeshStandardMaterial["onBeforeCompile"] = (shader) => {
  shader.vertexShader = shader.vertexShader.replace(
    "#include <uv_vertex>",
    `#include <uv_vertex>
#ifdef USE_MAP
vMapUv=vec2(.5+position.x/25.,.5+(position.z+position.y*.81)/9.);
#endif
`,
  );
};
function grain() {
  return texture(1024, 256, (c) => {
    c.fillStyle = "#fff2d5";
    c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 550; i++) {
      c.strokeStyle =
        "rgba(91,39,9," + (0.05 + 0.34 * Math.sin(i * 0.24) ** 4) + ")";
      c.beginPath();
      for (let x = 0; x <= 1024; x += 8)
        c.lineTo(
          x,
          i / 2 +
            4 * Math.sin(x * 0.015 + i * 0.03) +
            1.2 * Math.sin(x * 0.042 + i),
        );
      c.stroke();
    }
  });
}
export default function Keyboard3D({
  volume,
  config,
  stack,
}: {
  volume?: number;
  config?: StudioConfig;
  stack: React.RefObject<T.Group>;
}) {
  const control =
    volume === undefined
      ? config?.layout === "75%" || !config
        ? "dial"
        : "none"
      : config?.control;
  const layout = config?.layout ?? "75%";
  const { keys, widths, width, depth } = layouts[layout];
  const palette = config?.keys ?? defaultKeys;
  const body = config?.color ?? "#c6bca9";
  const wood = useMemo(grain, []);
  useLayoutEffect(() => () => wood.dispose(), [wood]);
  const screen = config?.display === "on",
    rest = config?.rest ?? "off";
  const shell = {
    color: body,
    onBeforeCompile: woodUV,
    map: config?.material === "wood" ? wood : null,
    metalness:
      config?.material === "wood"
        ? 0
        : config?.material === "plastic"
          ? 0.03
          : 0.43,
    roughness:
      config?.material === "wood"
        ? 0.72
        : config?.material === "plastic"
          ? 0.24
          : 0.39,
  };
  const rail =
    screen || control === "touch" || (control === "dial" && layout !== "75%");
  const railDepth = screen ? 1.92 : 1.04;
  const stem = { Linear: "#e74622", Tactile: "#995329", Clicky: "#238cdb" }[
    config?.switch ?? "Linear"
  ];
  const atlas = useMemo(() => legends(keys, palette), [keys, palette]);
  const pcb = useMemo(circuit, []);
  const caps = useMemo(
    () =>
      widths.map((group) =>
        capGeometry(group[0].w, group).scale(
          1,
          config?.profile === "low"
            ? 0.52
            : config?.profile === "high"
              ? 1.65
              : 1,
          1,
        ),
      ),
    [widths, config?.profile],
  );
  const plate = useMemo(
    () => frame(width - 0.65, depth - 0.65, keys),
    [keys, width, depth],
  );
  const bezel = useMemo(
    () => frame(width - 0.06, depth - 0.06, null),
    [width, depth],
  );
  useLayoutEffect(() => () => atlas.dispose(), [atlas]);
  useLayoutEffect(() => () => pcb.dispose(), [pcb]);
  useLayoutEffect(() => () => caps.forEach((g) => g.dispose()), [caps]);

  return (
    <group ref={stack}>
      <group name="case">
        {rest !== "off" && (
          <RoundedBox
            args={[width, rest === "wood" ? 0.72 : 0.94, 3.25]}
            radius={rest === "wood" ? 0.19 : 0.42}
            position={[0, -0.57, depth / 2 + 2.05]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={rest === "wood" ? "#b97542" : "#48352d"}
              map={rest === "wood" ? wood : null}
              onBeforeCompile={woodUV}
              roughness={0.73}
            />
          </RoundedBox>
        )}
        {rail && (
          <group position={[0, 0, -depth / 2 - railDepth / 2 + 0.03]}>
            <RoundedBox
              args={[width, 1.15, railDepth + 0.12]}
              position-y={-0.365}
              radius={0.13}
            >
              <meshStandardMaterial {...shell} />
            </RoundedBox>
            {screen && (
              <group position={[width / 2 - 2.45, 0.53, 0]}>
                <Screen volume={volume ?? 60} />
              </group>
            )}
            {control === "touch" && (
              <group position={[screen ? -2.22 : 0, 0.28, 0]}>
                <TouchStrip
                  width={screen ? width - 5 : width}
                  volume={volume ?? 50}
                />
              </group>
            )}
            {control === "dial" && layout !== "75%" && (
              <group position={[width / 2 - 8.34 - (screen ? 4.7 : 0), 0, 2.6]}>
                <Dial />
              </group>
            )}
          </group>
        )}
        <RoundedBox
          args={[width, 0.58, depth]}
          radius={0.18}
          position-y={-0.65}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial {...shell} />
        </RoundedBox>
        <mesh rotation-x={-Math.PI / 2} position-y={-0.48}>
          <extrudeGeometry args={[bezel, bezelOptions]} />
          <meshStandardMaterial {...shell} />
        </mesh>
        <RoundedBox
          args={[width - 0.72, 0.09, depth - 0.72]}
          radius={0.04}
          position-y={-0.345}
        >
          <meshStandardMaterial color="#262623" roughness={0.46} />
        </RoundedBox>
      </group>
      <group name="pcb">
        <mesh position-y={-0.19}>
          <boxGeometry args={[width - 0.7, 0.105, depth - 0.7]} />
          <meshStandardMaterial
            map={pcb}
            roughness={0.86}
            metalness={0.1}
            envMapIntensity={0.06}
          />
        </mesh>
        <Batch group={keys} y={-0.13}>
          <cylinderGeometry args={[0.13, 0.13, 0.025, 12]} />
          <meshStandardMaterial color="#e5b356" metalness={0.45} />
        </Batch>
      </group>
      <group name="switches">
        <Batch group={keys} y={0.055}>
          <boxGeometry args={[0.66, 0.37, 0.66]} />
          <meshStandardMaterial color={stem} roughness={0.32} />
        </Batch>
        <Batch group={keys} y={0.285}>
          <boxGeometry args={[0.56, 0.115, 0.56]} />
          <meshStandardMaterial color="#dfd6c3" roughness={0.39} />
        </Batch>
        {[0, Math.PI / 2].map((angle) => (
          <Batch key={angle} group={keys} y={0.39}>
            <boxGeometry
              args={angle ? [0.32, 0.14, 0.105] : [0.105, 0.14, 0.32]}
            />
            <meshStandardMaterial color={stem} />
          </Batch>
        ))}
      </group>
      <group name="plate">
        <mesh
          rotation-x={-Math.PI / 2}
          position-y={0.08}
          castShadow
          receiveShadow
        >
          <extrudeGeometry args={[plate, plateOptions]} />
          <meshStandardMaterial
            color="#b8b5ad"
            metalness={0.55}
            roughness={0.36}
          />
        </mesh>
      </group>
      <group name="caps">
        {widths.map((group, i) => (
          <Batch key={group[0].w} group={group} y={0.438}>
            <primitive object={caps[i]} attach="geometry" />
            <meshStandardMaterial
              map={atlas}
              onBeforeCompile={patchUV}
              vertexColors
              roughness={0.72}
            />
          </Batch>
        ))}
        {layout === "75%" && control === "dial" && <Dial />}
      </group>
    </group>
  );
}

// Use the keyboard's tapered shell and legend atlas for the loose keys.
export function StageKeys({ still }: { still: boolean }) {
  const group = useRef<T.Group>(null!);
  const caps = useMemo(
    () =>
      ["K", "↑", "F"].map((label, index) => {
        const keys = [
          { label, index, x: 0, z: 0, w: 1, shade: [2, 0, 2][index] },
        ];
        return { keys, geometry: capGeometry(1, keys) };
      }),
    [],
  );
  const atlas = useMemo(
    () =>
      legends(
        caps.flatMap((c) => c.keys),
        defaultKeys,
      ),
    [caps],
  );
  useLayoutEffect(
    () => () => {
      atlas.dispose();
      caps.forEach((c) => c.geometry.dispose());
    },
    [atlas, caps],
  );
  useFrame(({ clock }) => {
    if (!still)
      group.current.children.forEach((g, i) => {
        g.position.y = Math.sin(clock.elapsedTime * 0.85 + i * 2) * 0.28;
        g.rotation.y = Math.sin(clock.elapsedTime * 0.46 + i) * 0.32;
      });
  });
  const positions: [number, number, number][] = [
    [-5.7, 0, -5.5],
    [4.1, 0, 6.2],
    [7.1, 0, 6.3],
  ];
  return (
    <group ref={group}>
      {caps.map(({ geometry, keys }, i) => (
        <group key={i} position={positions[i]}>
          <group
            scale={[1.52, 1.18, 0.88][i]}
            rotation={[0.37, -0.28, i === 1 ? -0.36 : 0.38]}
          >
            <Batch group={keys} y={0}>
              <primitive object={geometry} attach="geometry" />
              <meshStandardMaterial
                map={atlas}
                onBeforeCompile={patchUV}
                vertexColors
                roughness={0.64}
              />
            </Batch>
          </group>
        </group>
      ))}
    </group>
  );
}
