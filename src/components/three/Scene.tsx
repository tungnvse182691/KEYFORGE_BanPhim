import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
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
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  ACESFilmicToneMapping,
  PMREMGenerator,
  CanvasTexture,
  Group,
  MathUtils,
} from "three";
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
  const { scene, gl } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const target = generator.fromScene(room, 0.035);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.37;
    room.dispose();
    generator.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);
  return null;
});

// A baked contact shadow follows the case as the stack opens. Keeping it in
// model space avoids extra depth passes and a scaled shadow camera.
function CaseShadow({ width, depth }: { width: number; depth: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.filter = "blur(13px)";
    ctx.fillStyle = "white";
    ctx.fillRect(57, 52, 398, 152);
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <mesh receiveShadow rotation-x={-Math.PI / 2} position-y={-0.01}>
        <planeGeometry args={[width * 2.2, depth * 3.5]} />
        <shadowMaterial
          transparent
          opacity={0.14}
          color="#342011"
          depthWrite={false}
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[width * 1.25, depth * 1.58]} />
        <meshBasicMaterial
          map={map}
          color="#382618"
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </mesh>
    </>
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
const yawLimit = MathUtils.degToRad(80);
const low = MathUtils.degToRad(18);
const high = MathUtils.degToRad(76);
function useBoardAngles(enabled: boolean, still: boolean) {
  const canvas = useThree((s) => s.gl.domElement);
  const invalidate = useThree((s) => s.invalidate);
  const regress = useThree((s) => s.performance.regress);
  const angles = useRef({ yaw: 0.29, pitch: 0.88, touched: false });
  useEffect(() => {
    if (!enabled) return;
    const target = angles.current;
    let drag:
      | { id: number; x: number; y: number; yaw: number; pitch: number }
      | undefined;
    const previous = canvas.style.touchAction;
    canvas.style.touchAction = "none";
    function resist(value: number, min: number, max: number) {
      const edge = MathUtils.clamp(value, min, max);
      return still ? edge : edge + 0.045 * Math.tanh((value - edge) / 0.16);
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      target.touched = true;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        yaw: target.yaw,
        pitch: target.pitch,
      };
    }
    function move(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      target.yaw = resist(
        drag.yaw + ((e.clientX - drag.x) * 3.8) / canvas.clientWidth,
        -yawLimit,
        yawLimit,
      );
      target.pitch = resist(
        drag.pitch + ((e.clientY - drag.y) * 1.65) / canvas.clientHeight,
        low,
        high,
      );
      regress();
      invalidate();
    }
    function release(e: PointerEvent) {
      if (drag?.id !== e.pointerId) return;
      drag = undefined;
      target.yaw = MathUtils.clamp(target.yaw, -yawLimit, yawLimit);
      target.pitch = MathUtils.clamp(target.pitch, low, high);
      invalidate();
    }
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("lostpointercapture", release);
    return () => {
      canvas.style.touchAction = previous;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("lostpointercapture", release);
    };
  }, [canvas, enabled, invalidate, regress, still]);
  return angles;
}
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
  const angles = useBoardAngles(mode === "studio", still);
  const pitch = useRef(0.88);
  const open = useRef(0);
  const { width: span, depth } = layouts[config?.layout ?? "75%"];
  const front = config?.rest && config.rest !== "off" ? 3.7 : 0;
  const back =
    config?.display === "on"
      ? 1.64
      : volume !== undefined &&
          (config?.control === "touch" ||
            (config?.control === "dial" && config.layout !== "75%"))
        ? 1.04
        : 0;
  const totalDepth = depth + front + back;
  const { width, height } = useThree((s) => s.viewport);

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
    } else {
      const target = angles.current;
      if (!target.touched) target.yaw = 0.29 + Math.sin(t * 0.22) * 0.16;
      const follow = still ? 1 : 1 - Math.exp(-19 * dt);
      g.rotation.y = MathUtils.lerp(g.rotation.y, target.yaw, follow);
      // Hạ góc nhìn dần khi xoay sang hông để giữ rõ cạnh vỏ.
      const side = MathUtils.smoothstep(
        Math.abs(g.rotation.y),
        MathUtils.degToRad(45),
        yawLimit,
      );
      const elevationLimit = MathUtils.lerp(high, MathUtils.degToRad(32), side);
      const elevationTarget =
        low + ((target.pitch - low) * (elevationLimit - low)) / (high - low);
      pitch.current = MathUtils.lerp(pitch.current, elevationTarget, follow);
      camera.position.set(
        0,
        48 * Math.sin(pitch.current),
        48 * Math.cos(pitch.current),
      );
      camera.lookAt(0, 0, 0);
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
    stack.current.position.y = -rise / 2;
    floor.current.position.y = -rise / 2 - 1.065;
    const elevation = Math.atan2(
      camera.position.y,
      Math.hypot(camera.position.x, camera.position.z),
    );
    const yaw = g.rotation.y - Math.atan2(camera.position.x, camera.position.z);

    const projectedDepth =
      span * Math.abs(Math.sin(yaw)) + totalDepth * Math.abs(Math.cos(yaw));
    const projectedHeight =
      projectedDepth * Math.sin(elevation) +
      (rise + 2.55) * Math.cos(elevation);
    g.scale.setScalar(
      Math.min(
        width /
          (scroll
            ? span + 3.1
            : Math.max(
                span * 1.15,
                (span * Math.abs(Math.cos(yaw)) +
                  totalDepth * Math.abs(Math.sin(yaw))) *
                  1.1,
              )),
        height / (projectedHeight + 1.95),
      ),
    );
  }, -0.5);
  return (
    <>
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
  const dpr = slow
    ? 1
    : MathUtils.clamp(
        window.devicePixelRatio,
        wide && !coarse ? 1.25 : 1,
        1.75,
      );
  const studio = props.mode === "studio";
  const desk = useMemo(() => {
    if (!studio) return undefined;
    const tile = document.createElement("canvas");
    tile.width = tile.height = 160;
    const c = tile.getContext("2d")!;
    for (let i = 0; i < 25600; i++) {
      c.fillStyle = i % 2 ? "#502907" : "#fff";
      c.globalAlpha = 0.028 * (0.5 + 0.5 * Math.sin(i * i));
      c.fillRect(i % 160, Math.floor(i / 160), 1, 1);
    }
    return "url(" + tile.toDataURL() + ")";
  }, [studio]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (visible) setMounted(true);
  }, [visible]);
  return (
    <div
      style={{ position: "relative", width: "100%", height: "100%" }}
      ref={container}
      data-key-count={layouts[props.config?.layout ?? "75%"].keys.length}
    >
      {desk && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage: desk,
            maskImage: "radial-gradient(ellipse,#000 42%,transparent 72%)",
          }}
        />
      )}
      {mounted && (
        <Canvas
          shadows={studio}
          orthographic
          camera={{
            position: studio ? [0, 37, 30] : [0, 22, 18],
            zoom: studio ? 42 : 35,
            near: 0.1,
            far: 200,
          }}
          dpr={props.mode === "login" ? Math.min(dpr, 1.5) : dpr}
          performance={{ min: 1 / dpr }}
          frameloop={!visible ? "never" : still ? "demand" : "always"}
          onCreated={({ gl }) => {
            gl.setClearColor(0, 0);
            gl.toneMapping = ACESFilmicToneMapping;
            gl.toneMappingExposure = 0.98;
          }}
          gl={{ alpha: true, antialias: true }}
        >
          <hemisphereLight intensity={0.34} groundColor="#bcafa0" />
          <directionalLight
            castShadow={studio}
            position={[-12, 24, 9]}
            color="#fff4e7"
            intensity={2.05}
            shadow-mapSize={wide && !coarse ? [2048, 2048] : [1024, 1024]}
            shadow-camera-left={-16}
            shadow-camera-right={16}
            shadow-camera-top={16}
            shadow-camera-bottom={-16}
            shadow-normalBias={0.025}
            shadow-bias={-0.00012}
            shadow-radius={7}
          />
          <directionalLight
            position={[6, 4, -6]}
            intensity={0.54}
            color="#e4eeff"
          />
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
              <Bloom intensity={0.08} luminanceThreshold={1.02} />
              <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
              <Vignette offset={0.4} darkness={0.16} />
            </EffectComposer>
          )}
        </Canvas>
      )}
    </div>
  );
}
