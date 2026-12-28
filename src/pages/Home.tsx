import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import "./orbit.css";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import Anatomy from "./Anatomy";
export default function Home() {
  return (
    <>
      <main className="hero">
        <section>
          <small>
            <i /> Bàn phím cơ tùy chỉnh
          </small>
          <h1>
            Gõ là
            <br />
            nghiện<span>.</span>
          </h1>
          <p>
            Chọn switch, phối keycap và tạo nên chiếc bàn phím mang dấu ấn
            riêng.
          </p>
          <div className="actions flex">
            <Link to="/studio">
              Tự cấu hình <ArrowUpRight size={20} />
            </Link>
            <Link to="/shop">Xem cửa hàng</Link>
          </div>
        </section>
        <Orbit />
      </main>
      <Anatomy />
    </>
  );
}

const motion = matchMedia("(prefers-reduced-motion: reduce)");
function subscribe(update: () => void) {
  motion.addEventListener("change", update);
  return () => motion.removeEventListener("change", update);
}
const models = [
  { name: "Nhôm kem cam", folder: "", color: "#ed5c1d" },
  { name: "Biển xanh", folder: "bien/", color: "#457999" },
  { name: "Gạch đỏ", folder: "gach/", color: "#ac5141" },
];
const center = 24;
function orbitUrl(model: number, n: number) {
  return (
    "/orbit/" + models[model].folder + String(n).padStart(3, "0") + ".webp"
  );
}
function Orbit() {
  const reduced = useSyncExternalStore(subscribe, () => motion.matches);
  const ref = useRef<HTMLElement>(null);
  const [model, setModel] = useState(0);
  const desired = useRef(0);
  const touched = useRef(false);
  const resetView = useRef(() => {});
  async function select(index: number) {
    touched.current = true;
    desired.current = index;
    if (index === model) {
      resetView.current();
      return;
    }
    const poster = ref.current!.querySelectorAll("img")[index];
    try {
      await poster.decode();
    } catch {
      return;
    }
    if (desired.current === index) setModel(index);
  }
  useLayoutEffect(() => {
    const el = ref.current!.querySelector<HTMLElement>(".orbit-stage")!;
    const canvas = el.querySelector("canvas")!;
    const ctx = canvas.getContext("2d", {
      alpha: false,
      desynchronized: true,
    })!;
    const width = Math.min(
      1440,
      Math.ceil((el.clientWidth * devicePixelRatio) / 4) * 4,
    );
    canvas.hidden = true;
    canvas.width = width;
    canvas.height = (width * 3) / 4;
    const frames = new Map<number, ImageBitmap>();
    const queue = Array.from({ length: 49 }, (_, i) => i).sort(
      (a, b) => Math.abs(a - center) - Math.abs(b - center),
    );
    let pos = center,
      shown = center,
      velocity = 0,
      lastX = 0,
      lastTime = 0,
      pointer = -1,
      raf = 0,
      closed = false;
    const controller = new AbortController();
    let prev = performance.now();
    let timer: number | undefined;
    function idle() {
      if (touched.current || closed) return;
      pos = center + 1.1 * Math.sin((performance.now() - start) / 1700);
      schedule();
      timer = window.setTimeout(idle, 150);
    }
    const start = prev + 3000;
    if (!reduced && !touched.current) timer = window.setTimeout(idle, 3000);
    resetView.current = () => {
      pos = center;
      velocity = 0;
      schedule();
    };
    function schedule() {
      if (!raf && !closed) raf = requestAnimationFrame(tick);
    }
    async function load() {
      while (!closed && queue.length) {
        const i = queue.shift()!;
        try {
          const response = await fetch(orbitUrl(model, i), {
            signal: controller.signal,
          });
          if (!response.ok || closed) continue;
          const bitmap = await createImageBitmap(await response.blob(), {
            resizeWidth: width,
            resizeHeight: canvas.height,
            resizeQuality: "medium",
          });
          if (closed) {
            bitmap.close();
            return;
          }
          frames.set(i, bitmap);
          schedule();
        } catch {
          // Giữ khung gần nhất nếu một ảnh không tải được.
        }
      }
    }
    function tick(now: number) {
      raf = 0;
      const dt = Math.max(0, Math.min(50, now - prev));
      prev = now;
      if (pointer === -1) {
        pos = Math.max(0, Math.min(48, pos + velocity * dt));
        velocity *= Math.exp(-dt / 110);
      }
      let nearest = shown;
      for (const index of frames.keys()) {
        if (Math.abs(index - pos) < Math.abs(nearest - pos)) nearest = index;
      }
      if (nearest !== shown) {
        ctx.drawImage(frames.get(nearest)!, 0, 0);
        canvas.hidden = false;
        shown = nearest;
      }
      if (pointer === -1 && Math.abs(velocity) > 0.0005) schedule();
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return;
      touched.current = true;
      pointer = e.pointerId;
      el.setPointerCapture(pointer);
      velocity = 0;
      lastX = e.clientX;
      lastTime = e.timeStamp;
    }
    function move(e: PointerEvent) {
      if (e.pointerId !== pointer) return;
      const delta = ((e.clientX - lastX) * 58) / el.clientWidth;
      velocity = Math.max(
        -0.045,
        Math.min(0.045, delta / Math.max(8, e.timeStamp - lastTime)),
      );
      pos = Math.max(0, Math.min(48, pos + delta));
      lastX = e.clientX;
      lastTime = e.timeStamp;
      schedule();
    }
    function up(e: PointerEvent) {
      if (e.pointerId !== pointer) return;
      pointer = -1;
      prev = performance.now();
      if (e.type !== "pointerup" || e.timeStamp - lastTime >= 90) velocity = 0;
      schedule();
    }
    for (let i = 0; i < 4; i++) void load();
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      closed = true;
      clearTimeout(timer);
      controller.abort();
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      frames.forEach((frame) => frame.close());
    };
  }, [reduced, model]);
  return (
    <figure ref={ref} className="orbit">
      <div className="orbit-stage">
        {models.map((item, i) => (
          <img
            key={item.name}
            draggable={false}
            hidden={i !== model}
            src={orbitUrl(i, center)}
            fetchPriority={i === model ? "high" : "low"}
            alt={"Bàn phím KEYFORGE 75 " + item.name}
          />
        ))}
        <canvas aria-hidden="true" />
      </div>
      <figcaption>
        {!reduced && <span>↔　Kéo để xoay</span>}
        <div className="orbit-options">
          {models.map((item, i) => (
            <button
              type="button"
              key={item.name}
              aria-pressed={model === i}
              onPointerUp={(event) => {
                if (
                  event.pointerType === "touch" &&
                  event.isPrimary &&
                  event.currentTarget.contains(
                    document.elementFromPoint(event.clientX, event.clientY),
                  )
                )
                  void select(i);
              }}
              onClick={() => void select(i)}
            >
              <i style={{ background: item.color }} />
              {item.name}
            </button>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
