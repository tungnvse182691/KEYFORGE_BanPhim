import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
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
import { Group, MathUtils } from "three";
import Keyboard3D from "./Keyboard3D";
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
class OptionalLight extends Component<{ children: ReactNode }> {
  state = { offline: false };
  static getDerivedStateFromError() {
    return { offline: true };
  }
  render() {
    return this.state.offline ? null : this.props.children;
  }
}
function Product({ view, still }: { view: number; still: boolean }) {
  const ref = useRef<Group>(null!);
  const width = useThree((s) => s.viewport.width);
  useFrame(({ clock, pointer }, dt) => {
    const g = ref.current,
      t = still ? 0 : clock.elapsedTime;
    const k = still ? 1 : 1 - Math.exp(-6 * dt);
    g.position.y = Math.sin(t * 1.35) * width * 0.004;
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
  });
  return (
    <group position-y={width * 0.035}>
      <group scale={width / 19.9} ref={ref} rotation={[0, 0.48, 0]}>
        <Keyboard3D />
      </group>
      <ContactShadows
        position={[0, -width * (view === 1 ? 0.175 : 0.082), 0]}
        scale={width * 1.15}
        blur={2.05}
        opacity={0.45}
        far={width * 0.26}
        resolution={512}
        color="#493322"
        frames={Infinity}
      />
    </group>
  );
}
export default function Scene({ view }: { view: number }) {
  const wide = useMedia("(min-width:768px)"),
    still = useMedia("(prefers-reduced-motion: reduce)");
  const [slow, set] = useState(false);
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 22, 18], zoom: 35, near: 0.1, far: 200 }}
      dpr={[1, 1.75]}
      frameloop={still ? "demand" : "always"}
      onCreated={({ gl }) => {
        gl.setClearColor(0, 0);
      }}
      gl={{ alpha: true, antialias: true }}
    >
      <hemisphereLight intensity={0.55} groundColor="#bcafa0" />
      <directionalLight position={[-8, 14, 6]} intensity={1.45} />
      <directionalLight position={[6, 4, -6]} intensity={0.35} />
      <OptionalLight>
        <Suspense fallback={null}>
          <Environment preset="studio" environmentIntensity={0.21} />
        </Suspense>
      </OptionalLight>
      <Product view={view} still={still} />
      <PerformanceMonitor onDecline={() => set(true)} />
      <AdaptiveDpr />
      {wide && !slow && (
        <EffectComposer multisampling={2}>
          <Bloom intensity={0.025} luminanceThreshold={0.93} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.4} darkness={0.12} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
