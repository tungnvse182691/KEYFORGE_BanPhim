import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Product } from "../lib/types";

const photos = {
  nhom: ["18382824", "Bàn phím hai tông màu trên nền nâu"],
  soi: ["18102385", "Bàn phím trắng cùng các phím rời"],
  reu: ["14008190", "Bàn phím đỏ trắng trên tấm lót họa tiết"],
  dao: ["3829226", "Góc nghiêng bàn phím trên bàn làm việc"],
  bien: ["18382823", "Góc nhìn chéo từ trên xuống"],
  than: ["18382829", "Cận cảnh cụm phím bên phải"],
  cat: ["10988699", "Bề mặt phím màu kem và xám"],
  gach: ["34877292", "Chi tiết phím nhấn màu cam"],
};
type Model = keyof typeof photos;
const angles: Record<Model, Model[]> = {
  nhom: ["than", "bien", "cat"],
  soi: ["cat", "dao", "than"],
  reu: ["gach", "cat", "dao"],
  dao: ["than", "gach", "soi"],
  bien: ["nhom", "than", "dao"],
  than: ["bien", "gach", "cat"],
  cat: ["soi", "gach", "bien"],
  gach: ["cat", "dao", "nhom"],
};
function url(id: string, width: number) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;
}
export function Preview({ product }: { product: Product }) {
  const id = photos[product.id as Model]?.[0];
  const [failed, setFailed] = useState<string>();
  return (
    <div className="board-preview">
      {id && failed !== id ? (
        <img
          loading="lazy"
          decoding="async"
          src={url(id, 800)}
          alt={`Ảnh minh họa thực tế cho bàn phím cơ ${product.name}`}
          onError={() => setFailed(id)}
        />
      ) : (
        <strong>{product.name}</strong>
      )}
    </div>
  );
}

import { ChevronLeft, ChevronRight, Box } from "lucide-react";
import { hasWebGL } from "../components/ui/Fallback";
import { fromPreset, palettes, type StudioConfig } from "../lib/studio";

const Scene = lazy(() => import("../components/three/Scene"));
const keyColors: Record<string, StudioConfig["keys"]> = {
  ...palettes,
  "Ngà voi": ["#fff5dc", "#ddc9a9", "#a77444"],
  "Trắng sữa": ["#fff9ef", "#f8dfd2", "#e49379"],
  "Xám khói": ["#626269", "#414148", "#262629"],
  "Kem nhạt": ["#fff5de", "#e6d7ba", "#b6996c"],
};
class SceneBoundary extends Component<{
  children: ReactNode;
  onFailure: () => void;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function canRender() {
  return !matchMedia("(prefers-reduced-motion: reduce)").matches && hasWebGL();
}
export function Gallery({ product }: { product: Product }) {
  const model = product.id as Model;
  const [enabled, setEnabled] = useState(canRender);
  const [broken, setBroken] = useState(false);
  const hasScene = enabled && !broken;
  // -1 is the model. Photo indices stay stable when the motion preference changes.
  const [selection, select] = useState(enabled ? -1 : 0);
  const index = hasScene ? selection : Math.max(selection, 0);
  const showing = index === -1;
  const [failed, fail] = useState<string[]>([]);
  const start = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setEnabled(canRender());
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  if (!Object.hasOwn(angles, model)) return <Preview product={product} />;
  const images = [model, ...angles[model]].map((key) => photos[key]);
  const [id, alt] = images[Math.max(index, 0)];
  const first = hasScene ? -1 : 0;
  function move(step: number) {
    const next = index + step;
    select(
      next < first ? images.length - 1 : next >= images.length ? first : next,
    );
  }
  const photo = failed.includes(id) ? (
    <strong>{product.name}</strong>
  ) : (
    <img
      key={id}
      src={url(id, 1600)}
      srcSet={`${url(id, 800)} 800w, ${url(id, 1600)} 1600w`}
      sizes="(max-width: 850px) 92vw, (max-width: 1320px) 48vw, 625px"
      alt={product.name + " · " + alt}
      onError={() => fail((old) => [...old, id])}
    />
  );
  return (
    <section className="gallery" aria-label="Thư viện ảnh sản phẩm">
      <div
        className="gallery-main"
        onTouchStartCapture={(e) => {
          const t = e.touches[0];
          start.current =
            e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEndCapture={(e) => {
          const origin = start.current;
          start.current = null;
          if (!origin) return;
          const t = e.changedTouches[0],
            dx = t.clientX - origin.x;
          // Reserve long horizontal swipes for navigation and shorter drags for rotation.
          if (
            showing &&
            (Math.abs(dx) < e.currentTarget.clientWidth * 0.32 ||
              Math.abs(dx) < Math.abs(t.clientY - origin.y) * 3)
          )
            return;
          if (
            Math.abs(dx) > 45 &&
            Math.abs(dx) > Math.abs(t.clientY - origin.y) * 1.5
          )
            move(dx < 0 ? 1 : -1);
        }}
        onTouchCancel={() => {
          start.current = null;
        }}
      >
        {hasScene && (
          <div
            className="gallery-scene"
            hidden={!showing}
            aria-label={"Mô hình 3D " + product.name}
          >
            <SceneBoundary onFailure={() => setBroken(true)}>
              <Suspense fallback={photo}>
                <Scene
                  mode="studio"
                  config={{
                    ...fromPreset(product),
                    color: product.color,
                    keys:
                      keyColors[product.keycapColor] ?? palettes["Kem và cam"],
                  }}
                />
              </Suspense>
            </SceneBoundary>
            <span>3D - kéo để xoay</span>
          </div>
        )}
        {!showing && photo}
        <div className="gallery-arrows">
          <button aria-label="Khung trước" onClick={() => move(-1)}>
            <ChevronLeft size={19} />
          </button>
          <button aria-label="Khung tiếp theo" onClick={() => move(1)}>
            <ChevronRight size={19} />
          </button>
        </div>
      </div>
      <div
        className="gallery-strip"
        style={{
          gridTemplateColumns: `repeat(${images.length - first},minmax(0,1fr))`,
        }}
      >
        {hasScene && (
          <button
            className="model-tile"
            aria-pressed={showing}
            onClick={() => select(-1)}
          >
            <Box size={20} />
            3D
          </button>
        )}
        {images.map(([photo, label], i) => (
          <button
            key={photo}
            aria-pressed={i === index}
            aria-label={`Ảnh ${i + 1} · ${label}`}
            onClick={() => select(i)}
          >
            <img
              src={url(photo, 320)}
              alt=""
              onError={(e) => {
                e.currentTarget.hidden = true;
              }}
            />
            <span>Ảnh {i + 1}</span>
          </button>
        ))}
      </div>
      <p>
        Ảnh minh họa thực tế từ Pexels, màu sắc thực tế có thể khác đôi chút.
      </p>
    </section>
  );
}
