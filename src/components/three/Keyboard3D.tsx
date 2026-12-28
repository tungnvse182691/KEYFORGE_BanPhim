import { useLayoutEffect, useMemo, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import * as T from "three";

type Key = {
  x: number;
  z: number;
  w: number;
  label: string;
  color: string;
  index: number;
};
const keys: Key[] = [];
const cream = "#eee5d3",
  graphite = "#353432",
  orange = "#ed500b";
function row(z: number, ...parts: string[]) {
  let x = -8.08;
  for (const part of parts) {
    const [label, width, shade] = part.split(":");
    const w = Number(width || 1);
    if (label !== "_") {
      const color = shade === "o" ? orange : shade === "d" ? graphite : cream;
      keys.push({ x: x + w / 2, z, w, label, color, index: keys.length });
    }
    x += w;
  }
}
row(
  -2.6,
  "Esc:1:o",
  "_:0.35",
  ..."F1 F2 F3 F4".split(" "),
  "_:0.25",
  ..."F5 F6 F7 F8".split(" ").map((k) => k + ":1:d"),
  "_:0.25",
  ..."F9 F10 F11 F12".split(" "),
  "_:0.15",
  "Del:1:d",
);
row(
  -1.4,
  ..."` 1 2 3 4 5 6 7 8 9 0 - =".split(" "),
  "←:2:d",
  "_:0.16",
  "Home:1:d",
);
row(-0.4, "Tab:1.5:d", ..."QWERTYUIOP[]", "\\:1.5", "_:0.16", "PgUp:1:d");
row(0.6, "Caps:1.75:d", ..."ASDFGHJKL;'", "Enter:2.25:o", "_:0.16", "PgDn:1:d");
row(
  1.6,
  "Shift:2.25:d",
  ..."ZXCVBNM,./",
  "Shift:1.75:d",
  "↑:1:d",
  "_:0.16",
  "End:1:d",
);
row(
  2.6,
  "Ctrl:1.25:d",
  "◆:1.25:d",
  "Alt:1.25:d",
  " :6.25",
  "Alt:1:d",
  "Fn:1:d",
  "Ctrl:1:d",
  "←:1:d",
  "↓:1:d",
  "_:0.16",
  "→:1:d",
);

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

function legends() {
  return texture(2048, 2048, (ctx) => {
    for (const { index, label, color, w } of keys) {
      ctx.save();
      ctx.translate((index % 8) * 256 + 128, Math.floor(index / 8) * 160 + 80);
      ctx.fillStyle = color;
      ctx.fillRect(-128, -80, 256, 160);
      ctx.scale(224 / (w - 0.08), 128 / 0.92);
      ctx.fillStyle = color === cream ? "#23221f" : "#fff8e9";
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
          -(80 + (128 * z) / 0.92) / 2048,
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
    1 - (Math.floor(k.index / 8) * 160) / 2048,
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
const widths = [...new Set(keys.map((k) => k.w))].map((w) =>
  keys.filter((k) => k.w === w),
);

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
    group.forEach(({ x, z }, i) =>
      ref.current.setMatrixAt(i, m.makeTranslation(x, y, z)),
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
    ctx.fillStyle = "#103e34";
    ctx.fillRect(0, 0, 1536, 640);
    for (let i = 0; i < 72; i++) {
      const x = (i * 179) % 1450,
        y = i * 9;
      ctx.strokeStyle = "#397b59";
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

export default function Keyboard3D() {
  const atlas = useMemo(legends, []);
  const pcb = useMemo(circuit, []);
  const caps = useMemo(
    () => widths.map((group) => capGeometry(group[0].w, group)),
    [],
  );
  useLayoutEffect(
    () => () => {
      atlas.dispose();
      pcb.dispose();
      caps.forEach((geometry) => geometry.dispose());
    },
    [atlas, pcb, caps],
  );
  return (
    <group>
      <RoundedBox
        args={[16.8, 0.58, 6.8]}
        radius={0.21}
        position-y={-0.65}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#c6bca9"
          roughness={0.34}
          metalness={0.71}
        />
      </RoundedBox>
      <RoundedBox args={[16.46, 0.09, 6.46]} radius={0.04} position-y={-0.345}>
        <meshStandardMaterial
          color="#262623"
          metalness={0.45}
          roughness={0.46}
        />
      </RoundedBox>
      <RoundedBox args={[16.67, 0.105, 6.66]} radius={0.035} position-y={-0.19}>
        <meshStandardMaterial map={pcb} roughness={0.38} metalness={0.39} />
      </RoundedBox>
      <RoundedBox
        args={[16.72, 0.235, 6.7]}
        radius={0.105}
        position-y={0.075}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          color="#dfd4be"
          metalness={0.72}
          roughness={0.31}
        />
      </RoundedBox>
      <RoundedBox
        args={[16.24, 0.07, 6.28]}
        radius={0.032}
        position-y={0.18}
        receiveShadow
      >
        <meshStandardMaterial
          color="#292825"
          roughness={0.56}
          metalness={0.44}
        />
      </RoundedBox>
      <Batch group={keys} y={0.313}>
        <boxGeometry args={[0.64, 0.22, 0.64]} />
        <meshStandardMaterial
          color="#baa992"
          transparent
          opacity={0.74}
          roughness={0.28}
        />
      </Batch>
      <Batch group={keys} y={0.39}>
        <boxGeometry args={[0.34, 0.15, 0.34]} />
        <meshStandardMaterial color={orange} />
      </Batch>
      {widths.map((group, i) => (
        <Batch key={i} group={group} y={0.438}>
          <primitive object={caps[i]} attach="geometry" />
          <meshStandardMaterial
            map={atlas}
            onBeforeCompile={patchUV}
            vertexColors
            roughness={0.72}
          />
        </Batch>
      ))}
      <Dial />
    </group>
  );
}
