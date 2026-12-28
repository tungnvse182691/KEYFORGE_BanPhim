import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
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
function CaseShadow({
  width,
  depth,
  dynamic,
}: {
  width: number;
  depth: number;
  dynamic: boolean;
}) {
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
      {dynamic && (
        <mesh receiveShadow rotation-x={-Math.PI / 2} position-y={-0.01}>
          <planeGeometry args={[width * 2.2, depth * 3.5]} />
          <shadowMaterial
            transparent
            opacity={0.14}
            color="#342011"
            depthWrite={false}
          />
        </mesh>
      )}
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
  view?: { index: number };
};
const heroYaw = MathUtils.degToRad(14);
const heroPitch = MathUtils.degToRad(34);
const oppositePitch = MathUtils.degToRad(31);
const pole = Math.PI / 2 - 0.001;
function useBoardAngles(
  enabled: boolean,
  hero: boolean,
  view: SceneProps["view"],
) {
  const canvas = useThree((s) => s.gl.domElement);
  const invalidate = useThree((s) => s.invalidate);
  const setDpr = useThree((s) => s.setDpr);
  const initialDpr = useThree((s) => s.viewport.initialDpr);
  const mobile = useMedia("(max-width:767px), (pointer:coarse)");
  const sample = useRef({ active: false, frames: 0, seconds: 0 });
  // Count rendered frames only during a drag, excluding demand-mode idle time.
  useFrame(({ viewport }, dt) => {
    const stats = sample.current;
    if (!stats.active) return;
    if (stats.frames === 0 || dt > 0.5) {
      stats.frames = 1;
      stats.seconds = 0;
      return;
    }
    stats.frames++;
    stats.seconds += dt;
    if (stats.seconds < 0.75 || stats.frames < 5) return;
    const fps = (stats.frames - 1) / stats.seconds;
    const floor = Math.min(initialDpr, 1.5);
    const next =
      fps < 30
        ? Math.max(floor, viewport.dpr - 0.25)
        : fps > 50
          ? Math.min(initialDpr, viewport.dpr + 0.25)
          : viewport.dpr;
    if (next !== viewport.dpr) setDpr(next);
    stats.frames = 0;
  });
  const angles = useRef({
    yaw: hero ? heroYaw : 0.29,
    pitch: hero ? heroPitch : 0.88,
    touched: false,
  });
  useEffect(() => {
    if (!hero || !view) return;
    const target = angles.current;
    const delta = [heroYaw, 0, -heroYaw][view.index] - target.yaw;
    target.yaw += Math.atan2(Math.sin(delta), Math.cos(delta));
    target.pitch = [heroPitch, pole, oppositePitch][view.index];
    target.touched = true;
    invalidate();
  }, [hero, view, invalidate]);
  useEffect(() => {
    if (!enabled) return;
    const target = angles.current;
    let drag:
      | {
          moving: boolean;
          id: number;
          x: number;
          y: number;
          yaw: number;
          pitch: number;
        }
      | undefined;
    const previous = canvas.style.touchAction;
    canvas.style.touchAction = hero ? "pan-y" : "none";
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      target.touched = true;
      drag = {
        moving: false,
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        yaw: target.yaw,
        pitch: target.pitch,
      };
    }
    function move(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      target.yaw = drag.yaw + ((e.clientX - drag.x) * 4.6) / canvas.clientWidth;
      target.pitch = MathUtils.clamp(
        drag.pitch + ((e.clientY - drag.y) * 3.5) / canvas.clientHeight,
        -pole,
        pole,
      );
      if (!drag.moving) {
        drag.moving = true;
        if (mobile) sample.current = { active: true, frames: 0, seconds: 0 };
        else setDpr(Math.min(initialDpr, canvas.clientWidth > 600 ? 0.8 : 1));
      }
      invalidate();
    }
    function release(e: PointerEvent) {
      if (drag?.id !== e.pointerId) return;
      sample.current.active = false;
      if (drag.moving) setDpr(initialDpr);
      drag = undefined;
      invalidate();
    }
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("lostpointercapture", release);
    return () => {
      sample.current.active = false;
      canvas.style.touchAction = previous;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("lostpointercapture", release);
    };
  }, [canvas, enabled, hero, invalidate, initialDpr, setDpr, mobile]);
  return angles;
}
function Product({
  view,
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
  const angles = useBoardAngles(
    mode === "studio" || mode === "hero",
    mode === "hero",
    view,
  );
  const pitch = useRef(mode === "hero" ? heroPitch : 0.88);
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

  useFrame(({ clock, pointer, camera, invalidate }, dt) => {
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
      if (mode === "hero" && !target.touched)
        target.yaw = heroYaw + Math.sin(t * 0.22) * 0.045;
      const follow = still
        ? 1
        : 1 - Math.exp(-(mode === "hero" ? 11 : 19) * dt);
      g.rotation.y = MathUtils.lerp(g.rotation.y, target.yaw, follow);
      pitch.current = MathUtils.lerp(pitch.current, target.pitch, follow);
      if (
        !still &&
        ((mode === "hero" && !target.touched) ||
          Math.abs(g.rotation.y - target.yaw) > 0.0005 ||
          Math.abs(pitch.current - target.pitch) > 0.0005 ||
          Math.abs(amount - Number(!!exploded)) > 0.0001)
      )
        invalidate();
      floor.current.visible = pitch.current > 0;
      const parts = stack.current.children;
      // Draw the nearest opaque layer first so depth testing rejects covered pixels.
      const order = pitch.current > 0 ? -1 : 1;
      for (let i = 0; i < parts.length; i++) parts[i].renderOrder = i * order;
      const underside = parts[0].getObjectByName("underside");
      if (underside) underside.visible = pitch.current < 0.12;
      // Keep the plate and switch housings visible through the key gaps.
      parts[1].visible = amount > 0.0001;
      parts[2].visible = amount > 0.0001 || pitch.current > -0.06;
      parts[3].visible = amount > 0.0001 || pitch.current > -0.06;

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
      projectedDepth * Math.abs(Math.sin(elevation)) +
      (rise + 2.55) * Math.cos(elevation);
    const projectedWidth =
      span * Math.abs(Math.cos(yaw)) + totalDepth * Math.abs(Math.sin(yaw));
    if (mode === "hero") {
      // Ưu tiên chiều ngang, chỉ thu đều khi góc xoay có thể làm phím tràn khung.
      const fitWidth = (width * 0.91) / Math.max(span, projectedWidth);
      g.scale.setScalar(Math.min(fitWidth, (height * 0.94) / projectedHeight));
      return;
    }
    g.scale.setScalar(
      Math.min(
        width /
          (scroll ? span + 3.1 : Math.max(span * 1.15, projectedWidth * 1.1)),
        height / (projectedHeight + 1.95),
      ),
    );
  }, -0.5);
  return (
    <>
      <group
        ref={ref}
        rotation={[
          0,
          mode === "hero" ? heroYaw : mode === "login" ? 0.36 : 0,
          0,
        ]}
      >
        <Keyboard3D volume={volume} stack={stack} config={config} />
        {mode === "login" && <StageKeys still={still} />}
        <group ref={floor}>
          <CaseShadow width={span} depth={totalDepth} dynamic={!!exploded} />
        </group>
      </group>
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
  const hero = props.mode === "hero";
  const interactive = hero || props.mode === "studio";
  const dpr = interactive
    ? Math.min(window.devicePixelRatio, wide && !coarse ? 1.25 : 2)
    : slow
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
          shadows={studio && !!props.exploded}
          orthographic
          camera={{
            position: studio || hero ? [0, 37, 30] : [0, 22, 18],
            zoom: studio || hero ? 42 : 35,
            near: 0.1,
            far: 200,
          }}
          dpr={props.mode === "login" ? Math.min(dpr, 1.5) : dpr}
          performance={{ min: 1 / dpr }}
          frameloop={
            !visible ? "never" : still || interactive ? "demand" : "always"
          }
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
            shadow-mapSize={[1024, 1024]}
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
          {(studio || hero) && (
            <directionalLight
              position={[3, -10, -5]}
              intensity={1.8}
              color="#fff5eb"
            />
          )}
          <StudioLight />
          {props.mode === "login" && (
            <directionalLight
              position={[1, 2, -9]}
              color="#ff591a"
              intensity={4.4}
            />
          )}
          <Product {...props} still={still} />
          {!interactive && visible && !still && !slow && (
            <PerformanceMonitor onDecline={() => setSlow(true)} />
          )}
          {!interactive && (slow ? <CappedDpr /> : <AdaptiveDpr />)}
          {!interactive && wide && !coarse && !slow && (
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
