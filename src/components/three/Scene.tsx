import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  OrbitControls,
  Environment,
  Lightformer,
  AdaptiveDpr,
  PerformanceMonitor,
} from "@react-three/drei";
import {
  EffectComposer,
  Bloom,
  Vignette,
  ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { CanvasTexture, Group, MathUtils } from "three";
import type { StudioConfig } from "../../lib/studio";
import Keyboard3D, { layouts, StageKeys } from "./Keyboard3D";
function useMedia(query: string) {
  const [value, set] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const update = () => set(m.matches);
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, [query]);
  return value;
}
// One local lighting capture per canvas, including when the network is offline.
const StudioLight = memo(function StudioLight() {
  return (
    <Environment resolution={64} frames={1} environmentIntensity={0.32}>
      <color attach="background" args={["#9a9790"]} />
      <Lightformer
        position={[0, 5, 0]}
        rotation-x={Math.PI / 2}
        scale={[10, 6, 1]}
        intensity={2}
      />
      <Lightformer
        position={[-5, 1, 0]}
        rotation-y={Math.PI / 2}
        scale={[8, 2, 1]}
        intensity={3}
      />
    </Environment>
  );
});

// A baked contact shadow follows the case as the stack opens. Keeping it in
// model space avoids extra depth passes and a scaled shadow camera.
function CaseShadow({ width, depth }: { width: number; depth: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.filter = "blur(18px)";
    ctx.fillStyle = "white";
    ctx.fillRect(57, 52, 398, 152);
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh rotation-x={-Math.PI / 2}>
      <planeGeometry args={[width * 1.25, depth * 1.58]} />
      <meshBasicMaterial
        map={map}
        color="#382618"
        transparent
        opacity={0.33}
        depthWrite={false}
      />
    </mesh>
  );
}
type SceneProps = {
  mode?: "hero" | "scroll" | "studio" | "login";
  config?: StudioConfig;
  progress?: { current: number };
  volume?: number;
  exploded?: boolean;
  view?: number;
};
function Product({
  view = 0,
  still,
  mode = "hero",
  config,
  progress,
  volume,
  exploded,
}: SceneProps & { still: boolean }) {
  const ref = useRef<Group>(null!);
  const stack = useRef<Group>(null!);
  const floor = useRef<Group>(null!);
  const touched = useRef(false);
  const open = useRef(0);
  const { width: span, depth } = layouts[config?.layout ?? "75%"];
  const front = config?.rest && config.rest !== "off" ? 3.7 : 0;
  const back =
    config?.display === "on"
      ? 1.92
      : volume !== undefined &&
          (config?.control === "touch" ||
            (config?.control === "dial" && config.layout !== "75%"))
        ? 1.04
        : 0;
  const totalDepth = depth + front + back;
  const { width, height } = useThree((s) => s.viewport);
  const prevSpan = useRef(span);
  useFrame(({ clock, pointer, camera }, dt) => {
    const g = ref.current;
    const t = still ? 0 : clock.elapsedTime;
    const k = still ? 1 : 1 - Math.exp(-6 * dt);
    if (mode === "login") {
      g.rotation.order = "YXZ";
      g.rotation.y = MathUtils.lerp(
        g.rotation.y,
        0.36 + Math.sin(t * 0.32) * 0.12 + (still ? 0 : pointer.x * 0.09),
        k,
      );
      g.rotation.x = MathUtils.lerp(
        g.rotation.x,
        -0.16 + (still ? 0 : pointer.y * 0.08),
        k,
      );
      g.position.y = Math.sin(t * 0.82) * height * 0.014;
      g.scale.setScalar(Math.min(width / 20.8, height / 14.4));
      floor.current.position.y = -1.53;
      return;
    }
    if (mode === "hero") {
      g.position.y = width * (0.035 + Math.sin(t * 1.35) * 0.004);
      g.rotation.order = "YXZ";
      g.rotation.y = MathUtils.lerp(
        g.rotation.y,
        [0.48, 0, -0.48][view] +
          (still ? 0 : pointer.x * 0.064 + Math.sin(t * 0.65) * 0.018),
        k,
      );
      g.rotation.x = MathUtils.lerp(
        g.rotation.x,
        (view === 1 ? 0.64 : 0) + (still ? 0 : pointer.y * 0.045),
        k,
      );
      g.scale.setScalar(width / 19.9);
      floor.current.position.y = -width * (view === 1 ? 0.175 : 0.082);
      return;
    }
    const p = still ? 0.78 : (progress?.current ?? 0);
    const scroll = mode === "scroll";
    const close = 1 - MathUtils.smoothstep(p, 0.835, 0.975);
    open.current = scroll
      ? MathUtils.smoothstep(p, 0, 0.27) * close
      : MathUtils.lerp(open.current, exploded ? 1 : 0, k);
    const amount = open.current;
    if (scroll) {
      // Lower the camera as the gaps open so each plane has its own silhouette.
      const elevation = 0.81 - 0.44 * amount;
      const yaw = -0.41 + 0.77 * p;
      camera.position.set(
        30 * Math.cos(elevation) * Math.sin(yaw),
        30 * Math.sin(elevation),
        30 * Math.cos(elevation) * Math.cos(yaw),
      );
      camera.lookAt(0, 0, 0);
    } else if (!touched.current) {
      g.rotation.y = 0.29 + Math.sin(t * 0.22) * 0.16;
    }
    const layers = stack.current.children;
    // The stack is ordered from the case to the keycaps. Open from the top down.
    let rise = 0;
    for (let i = 0; i < layers.length; i++) {
      if (i > 0)
        rise += scroll
          ? 3.6 *
            close *
            MathUtils.smoothstep(p, (4 - i) * 0.15, (4 - i) * 0.15 + 0.23)
          : 3.1 * amount;
      layers[i].position.y = rise;
    }
    stack.current.position.z = (back - front) / 2;
    stack.current.scale.x = still
      ? 1
      : MathUtils.lerp((stack.current.scale.x * prevSpan.current) / span, 1, k);
    prevSpan.current = span;
    stack.current.position.y = -rise / 2;
    floor.current.position.y = -rise / 2 - 1.42;
    const elevation = Math.atan2(
      camera.position.y,
      Math.hypot(camera.position.x, camera.position.z),
    );
    const yaw = g.rotation.y - Math.atan2(camera.position.x, camera.position.z);
    const visibleSpan = span * stack.current.scale.x;
    const projectedDepth =
      visibleSpan * Math.abs(Math.sin(yaw)) +
      totalDepth * Math.abs(Math.cos(yaw));
    const projectedHeight =
      projectedDepth * Math.sin(elevation) +
      (rise + 2.55) * Math.cos(elevation);
    g.scale.setScalar(
      Math.min(
        width /
          (volume === undefined
            ? span + 3.1
            : Math.max(
                visibleSpan + 2.5 + (24 - visibleSpan) * 0.35,
                visibleSpan * Math.abs(Math.cos(yaw)) +
                  totalDepth * Math.abs(Math.sin(yaw)) +
                  1.2,
              )),
        height / (projectedHeight + 1.95),
      ),
    );
  }, -0.5);
  return (
    <>
      {mode === "studio" && (
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          enableDamping={!still}
          regress
          dampingFactor={0.09}
          minPolarAngle={0.17}
          maxPolarAngle={1.39}
          minAzimuthAngle={-1.05}
          maxAzimuthAngle={1.05}
          onStart={() => {
            touched.current = true;
          }}
        />
      )}
      <group
        ref={ref}
        rotation={[0, mode === "hero" ? 0.48 : mode === "login" ? 0.36 : 0, 0]}
      >
        <Keyboard3D volume={volume} stack={stack} config={config} />
        {mode === "login" && <StageKeys still={still} />}
        {mode !== "hero" && (
          <group ref={floor}>
            <CaseShadow width={span} depth={totalDepth} />
          </group>
        )}
      </group>
      {mode === "hero" && (
        <group ref={floor}>
          <ContactShadows
            scale={width * 1.15}
            blur={2.05}
            opacity={0.45}
            far={width * 0.26}
            resolution={512}
            color="#493322"
          />
        </group>
      )}
    </>
  );
}
// AdaptiveDpr restores the original resolution on cleanup. Apply the slow
// device cap after that cleanup, even if a drag was in progress.
function CappedDpr() {
  const setDpr = useThree((s) => s.setDpr);
  useEffect(() => setDpr(1), [setDpr]);
  return null;
}
export default function Scene(props: SceneProps) {
  const container = useRef<HTMLDivElement>(null!);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const wide = useMedia("(min-width:768px)"),
    still = useMedia("(prefers-reduced-motion: reduce)");
  const coarse = useMedia("(pointer: coarse)");
  const [slow, setSlow] = useState(() => navigator.hardwareConcurrency <= 4);
  const dpr = slow ? 1 : MathUtils.clamp(window.devicePixelRatio, 1, 1.75);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (visible) setMounted(true);
  }, [visible]);
  return (
    <div
      style={{ width: "100%", height: "100%" }}
      ref={container}
      data-key-count={layouts[props.config?.layout ?? "75%"].keys.length}
    >
      {mounted && (
        <Canvas
          orthographic
          camera={{ position: [0, 22, 18], zoom: 35, near: 0.1, far: 200 }}
          dpr={props.mode === "login" ? Math.min(dpr, 1.5) : dpr}
          performance={{ min: 1 / dpr }}
          frameloop={!visible ? "never" : still ? "demand" : "always"}
          onCreated={({ gl }) => {
            gl.setClearColor(0, 0);
          }}
          gl={{ alpha: true, antialias: true }}
        >
          <hemisphereLight intensity={0.55} groundColor="#bcafa0" />
          <directionalLight position={[-8, 14, 6]} intensity={1.45} />
          <directionalLight position={[6, 4, -6]} intensity={0.35} />
          <StudioLight />
          {props.mode === "login" && (
            <directionalLight
              position={[1, 2, -9]}
              color="#ff591a"
              intensity={4.4}
            />
          )}
          <Product {...props} still={still} />
          {visible && !still && !slow && (
            <PerformanceMonitor onDecline={() => setSlow(true)} />
          )}
          {slow ? <CappedDpr /> : <AdaptiveDpr />}
          {wide && !coarse && !slow && (
            <EffectComposer multisampling={2}>
              <Bloom intensity={0.025} luminanceThreshold={0.93} />
              <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
              <Vignette offset={0.4} darkness={0.12} />
            </EffectComposer>
          )}
        </Canvas>
      )}
    </div>
  );
}
