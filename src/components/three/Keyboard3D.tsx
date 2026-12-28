import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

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
  map.anisotropy = 4;
  return map;
}

function legends(keys: Key[], palette: StudioConfig["keys"]) {
  return texture(2048, 2240, (ctx) => {
    for (const { index, label, shade, w, tall } of keys) {
      const color = palette[shade];
      ctx.save();
      ctx.translate((index % 8) * 256 + 128, Math.floor(index / 8) * 160 + 80);
      ctx.fillStyle = color;
      ctx.fillRect(-128, -80, 256, 160);
      ctx.scale(224 / (w - 0.08), 128 / (0.92 * (tall ? 2.08 : 1)));
      ctx.fillStyle = new T.Color(color).g > 0.32 ? "#23221f" : "#fff8e9";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const size = label.length > 1 ? (w === 1 ? 0.225 : 0.265) : 0.39;
      ctx.scale(0.01, 0.01);
      ctx.font = "700 " + size * 100 + "px Arial";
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
  const steps = 3,
    stride = 4 * (steps + 1);
  const rings = [
    [-0.117, 0.028, 0.1, 0.22],
    [-0.082, 0.002, 0.105, 0.43],
    [0.028, 0, 0.095, 0.57],
    [0.075, 0, 0.095, 0.72],
    [0.398, 0.066, 0.105, 0.69],
    [0.462, 0.092, 0.092, 0.98],
    [0.485, 0.112, 0.085, 1],
    [0.492, 0.14, 0.075, 1],
    [0.473, 0.22, 0.06, 1],
    [0.448, 0.326, 0.045, 1],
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
  const center = pos.length / 3;
  pos.push(0, 0.445, 0);
  uv.push(128 / 2048, -80 / 2240);
  colors.push(1, 1, 1);
  for (let j = 0; j < stride; j++)
    faces.push(center, top + ((j + 1) % stride), top + j);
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

// Grain in local coordinates stays attached to the part during orbit.
function finish(
  shader: Parameters<T.MeshStandardMaterial["onBeforeCompile"]>[0],
  brushed = false,
) {
  shader.vertexShader =
    "varying vec3 surfacePoint;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nsurfacePoint=position;",
    );
  shader.fragmentShader =
    "varying vec3 surfacePoint;\n" +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec3 grain=fract(floor(surfacePoint*vec3(${brushed ? "3.,145.,140." : "90."}))*0.1031);
grain+=dot(grain,grain.yzx+33.33);
float fleck=fract((grain.x+grain.y)*grain.z)-.5;
diffuseColor.rgb*=1.+fleck*${brushed ? ".135" : ".072"};`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor+=fleck*.08;",
      );
}
const brushedMetal: T.MeshStandardMaterial["onBeforeCompile"] = (shader) =>
  finish(shader, true);
const matte: T.MeshStandardMaterial["onBeforeCompile"] = (shader) =>
  finish(shader);
const patchUV: T.MeshStandardMaterial["onBeforeCompile"] = (shader) => {
  finish(shader);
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
    const r = Math.min(w, d) > 1 ? 0.19 : 0.055;
    const left = x - w / 2,
      right = x + w / 2,
      bottom = z - d / 2,
      top = z + d / 2;
    p.moveTo(left + r, bottom);
    p.lineTo(right - r, bottom);
    p.quadraticCurveTo(right, bottom, right, bottom + r);
    p.lineTo(right, top - r);
    p.quadraticCurveTo(right, top, right - r, top);
    p.lineTo(left + r, top);
    p.quadraticCurveTo(left, top, left, top - r);
    p.lineTo(left, bottom + r);
    p.quadraticCurveTo(left, bottom, left + r, bottom);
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

const plateOptions = { curveSegments: 2, depth: 0.125, bevelEnabled: false };
const bezelOptions = {
  depth: 0.78,
  bevelThickness: 0.03,
  bevelSize: 0.025,
  bevelSegments: 4,
};

function TouchStrip({ width, volume }: { width: number; volume: number }) {
  const length = width * 0.72;
  return (
    <group>
      <RoundedBox args={[length + 0.65, 0.11, 0.78]} radius={0.05}>
        <meshStandardMaterial
          color="#514c44"
          roughness={0.28}
          metalness={0.8}
        />
      </RoundedBox>
      <RoundedBox
        args={[length + 0.51, 0.095, 0.65]}
        radius={0.046}
        position-y={0.018}
      >
        <meshPhysicalMaterial
          color="#090b10"
          roughness={0.22}
          envMapIntensity={0.42}
          clearcoat={0.48}
          clearcoatRoughness={0.08}
        />
      </RoundedBox>
      {Array.from({ length: 25 }, (_, i) => (
        <mesh
          key={i}
          position={[(i / 24 - 0.5) * length, 0.067, 0]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[0.037, i % 6 === 0 ? 0.21 : 0.09]} />
          <meshBasicMaterial color="#777775" />
        </mesh>
      ))}
      <mesh
        position={[(volume / 100 - 0.5) * length, 0.072, 0]}
        rotation-x={-Math.PI / 2}
      >
        <circleGeometry args={[0.16, 32]} />
        <meshBasicMaterial color={[3.6, 0.21, 0.007]} toneMapped={false} />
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
        c.font = "bold 64px Arial";
        c.fillText("KEYFORGE", 16, 68);
        c.fillStyle = "#fff";
        c.font = "bold 76px Arial";
        c.fillText(volume + "%", 102, 170);
        c.font = "bold 62px Arial";
        c.fillText("92%", 349, 166);
        c.fillStyle = "#94e2ab";
        c.fillRect(386, 24, 94, 40);
        c.fillRect(484, 34, 9, 20);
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
    <group>
      <RoundedBox args={[3.36, 0.12, 1.32]} radius={0.055} position-y={-0.054}>
        <meshStandardMaterial color="#111215" roughness={0.12} />
      </RoundedBox>
      <mesh rotation-x={-Math.PI / 2} position-y={0.008}>
        <planeGeometry args={[3.24, 1.2]} />
        <meshPhysicalMaterial
          color="#08090a"
          emissive="white"
          emissiveMap={map}
          emissiveIntensity={1.35}
          envMapIntensity={0.18}
          roughness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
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
function Feet({ width, depth }: { width: number; depth: number }) {
  const ref = useRef<T.InstancedMesh>(null!);
  const geometry = useMemo(
    () => new RoundedBoxGeometry(1.75, 0.13, 0.6, 2, 0.06),
    [],
  );
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    let i = 0;
    const matrix = new T.Matrix4();
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        ref.current.setMatrixAt(
          i++,
          matrix.makeTranslation(
            x * (width / 2 - 1.5),
            -0.998,
            z * (depth / 2 - 0.65),
          ),
        );
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [width, depth]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, 4]}>
      <meshStandardMaterial color="#252423" roughness={0.8} />
    </instancedMesh>
  );
}
function Underside({ layout }: { layout: StudioConfig["layout"] }) {
  const { width, depth } = layouts[layout];
  const label = useMemo(
    () =>
      texture(1024, 368, (c) => {
        c.fillStyle = "#222324";
        c.beginPath();
        c.roundRect(0, 0, 1024, 368, 26);
        c.fill();
        c.fillStyle = "#ff7028";
        c.fillRect(46, 44, 14, 70);
        c.fillStyle = "#faf7ec";
        c.font = "900 78px Arial";
        c.fillText("KEYFORGE", 82, 108);
        c.font = "bold 52px Arial";
        c.textAlign = "right";
        c.fillText(layout, 972, 106);
        c.fillStyle = "#878787";
        c.fillRect(46, 144, 926, 3);
        c.textAlign = "left";
        c.fillStyle = "#faf7ec";
        c.font = "46px Arial";
        c.fillText("Nguồn  5 V ⎓ 500 mA", 46, 218);
        c.font = "38px monospace";
        c.fillText("Sê-ri  KF-" + layout.replace("%", "") + "-260018", 46, 310);
        for (let x = 636; x < 968;) {
          const w = 3 + ((x * 7) % 11);
          c.fillRect(x, 185, w, 130);
          x += w + 4 + (x % 6);
        }
      }),
    [layout],
  );
  useLayoutEffect(() => () => label.dispose(), [label]);
  return (
    <group name="underside" position-y={-0.945} rotation-x={Math.PI / 2}>
      <mesh>
        <planeGeometry args={[5.7, 2.05]} />
        <meshStandardMaterial transparent map={label} roughness={0.65} />
      </mesh>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <group
            key={x + "," + z}
            position={[x * (width / 2 - 0.56), z * (depth / 2 - 1.35), 0]}
          >
            <mesh>
              <circleGeometry args={[0.18, 24]} />
              <meshStandardMaterial color="#201f1e" />
            </mesh>
            <mesh position-z={0.012}>
              <circleGeometry args={[0.136, 24]} />
              <meshStandardMaterial
                color="#a09e99"
                metalness={0.72}
                roughness={0.34}
              />
            </mesh>
            {[0, Math.PI / 2].map((a) => (
              <mesh key={a} rotation-z={a + 0.38} position-z={0.02}>
                <planeGeometry args={[0.19, 0.042]} />
                <meshStandardMaterial color="#181817" />
              </mesh>
            ))}
          </group>
        )),
      )}
      <group position={[-width * 0.31, 0, 0]}>
        <RoundedBox args={[0.68, 1.42, 0.06]} radius={0.028}>
          <meshStandardMaterial color="#242424" />
        </RoundedBox>
        <RoundedBox args={[0.5, 0.67, 0.15]} position-y={0.27} radius={0.065}>
          <meshStandardMaterial color="#585858" />
        </RoundedBox>
        {[-0.15, 0, 0.15].map((y) => (
          <mesh key={y} position={[0, 0.27 + y, 0.08]}>
            <boxGeometry args={[0.38, 0.055, 0.03]} />
            <meshStandardMaterial color="#222" />
          </mesh>
        ))}
        <mesh position-y={-0.43} position-z={0.04}>
          <circleGeometry args={[0.087, 20]} />
          <meshStandardMaterial color={orange} />
        </mesh>
      </group>
    </group>
  );
}

function socketRim() {
  const face = new T.Shape();
  face.moveTo(-0.77, -0.32);
  face.lineTo(0.77, -0.32);
  face.lineTo(0.77, 0.32);
  face.lineTo(-0.77, 0.32);
  face.closePath();
  const hole = new T.Path();
  hole.absarc(0.32, 0, 0.195, -Math.PI / 2, Math.PI / 2, false);
  hole.absarc(-0.32, 0, 0.195, Math.PI / 2, Math.PI * 1.5, false);
  hole.closePath();
  face.holes.push(hole);
  return face;
}
const socket = socketRim();
const rimOptions = {
  depth: 0.115,
  bevelSize: 0.018,
  bevelThickness: 0.018,
  bevelSegments: 3,
};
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
    onBeforeCompile:
      config?.material === "wood"
        ? woodUV
        : config?.material === "plastic"
          ? matte
          : brushedMetal,
    map: config?.material === "wood" ? wood : null,
    metalness:
      config?.material === "wood"
        ? 0
        : config?.material === "plastic"
          ? 0.03
          : 0.65,
    roughness:
      config?.material === "wood"
        ? 0.72
        : config?.material === "plastic"
          ? 0.61
          : 0.32,
  };
  const rail =
    screen || control === "touch" || (control === "dial" && layout !== "75%");
  const railDepth = screen ? 1.64 : 1.04;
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
        <Underside layout={layout} />
        <Feet width={width} depth={depth} />
        <group
          position={[
            -width * 0.31,
            -0.43,
            -depth / 2 - (rail ? railDepth + 0.03 : 0),
          ]}
        >
          <mesh position-z={-0.15}>
            <extrudeGeometry args={[socket, rimOptions]} />
            <meshStandardMaterial {...shell} />
          </mesh>
          <RoundedBox args={[1.08, 0.44, 0.16]} radius={0.078}>
            <meshStandardMaterial
              color="#999691"
              metalness={0.78}
              roughness={0.24}
            />
          </RoundedBox>
          <RoundedBox args={[0.87, 0.265, 0.18]} radius={0.085}>
            <meshStandardMaterial color="#101011" />
          </RoundedBox>
          <mesh position-z={-0.105}>
            <boxGeometry args={[0.55, 0.048, 0.018]} />
            <meshStandardMaterial color="#74716d" />
          </mesh>
        </group>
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
              castShadow
              receiveShadow
              args={[width, 1.15, railDepth + 0.12]}
              position-y={-0.365}
              radius={0.13}
            >
              <meshStandardMaterial {...shell} />
            </RoundedBox>
            {screen && (
              <group position={[width / 2 - 2.02, 0.21, 0]}>
                <Screen volume={volume ?? 60} />
              </group>
            )}
            {control === "touch" && (
              <group position={[screen ? -2.22 : 0, 0.165, 0]}>
                <TouchStrip
                  width={screen ? width - 5 : width}
                  volume={volume ?? 50}
                />
              </group>
            )}
            {control === "dial" && layout !== "75%" && (
              <group
                position={[width / 2 - 8.34 - (screen ? 3.88 : 0), 0, 2.6]}
              >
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
        <mesh
          castShadow
          receiveShadow
          rotation-x={-Math.PI / 2}
          position-y={-0.48}
        >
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
          <meshStandardMaterial color="#29292a" roughness={0.53} />
        </Batch>
        <Batch group={keys} y={0.285}>
          <boxGeometry args={[0.56, 0.115, 0.56]} />
          <meshStandardMaterial color="#464441" roughness={0.39} />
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
            onBeforeCompile={brushedMetal}
            color="#777571"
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
              roughness={0.64}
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
