import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import "./orbit.css";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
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
const views = ["Góc nghiêng", "Nhìn từ trên", "Góc đối diện"];
const targets = [15, 24, 33];
function orbitUrl(n: number) {
  return "/orbit/" + String(n).padStart(3, "0") + ".webp";
}
function Orbit() {
  const reduced = useSyncExternalStore(subscribe, () => motion.matches);
  const ref = useRef<HTMLElement>(null);
  const [view, setView] = useState(0);
  const current = useRef(0);
  const go = useRef((_index: number) => {});
  function select(step: number) {
    current.current = (current.current + step + views.length) % views.length;
    setView(current.current);
    go.current(current.current);
  }
  const touchButton = useRef(false);
  function controls(step: number) {
    return {
      onPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
        touchButton.current = event.pointerType === "touch";
      },
      onPointerUp(event: React.PointerEvent<HTMLButtonElement>) {
        if (
          event.pointerType === "touch" &&
          event.isPrimary &&
          event.currentTarget.contains(
            document.elementFromPoint(event.clientX, event.clientY),
          )
        )
          select(step);
      },
      onClick(event: React.MouseEvent<HTMLButtonElement>) {
        if (!touchButton.current || event.detail === 0) select(step);
      },
    };
  }
  useLayoutEffect(() => {
    const center = targets[current.current];

    const el = ref.current!.querySelector<HTMLElement>(".orbit-stage")!;
    const canvas = el.querySelector("canvas")!;
    const ctx = canvas.getContext("2d", {
      alpha: false,
      desynchronized: true,
    })!;
    const width = Math.min(
      960,
      Math.floor((el.clientWidth * Math.min(devicePixelRatio, 1.5)) / 4) * 4,
    );
    canvas.hidden = true;
    canvas.width = width;
    canvas.height = (width * 3) / 4;
    const frames = new Map<number, ImageBitmap>();
    const queue = Array.from({ length: 49 }, (_, i) => i).sort(
      (a, b) => Math.abs(a - center) - Math.abs(b - center),
    );
    let pos = center,
      shown = targets[0],
      velocity = 0,
      lastX = 0,
      lastTime = 0,
      pointer = -1,
      raf = 0,
      visible = false,
      workers = 0,
      closed = false;
    const controller = new AbortController();
    let prev = performance.now();
    let transition: { from: number; to: number; start: number } | undefined;
    go.current = (index) => {
      velocity = 0;
      transition = { from: pos, to: targets[index], start: performance.now() };
      schedule();
    };
    function schedule() {
      if (visible && !raf && !closed) raf = requestAnimationFrame(tick);
    }
    async function load() {
      workers++;
      while (visible && !closed && queue.length) {
        const i = queue.shift()!;
        try {
          const response = await fetch(orbitUrl(i), {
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
      workers--;
    }
    function tick(now: number) {
      raf = 0;
      const dt = Math.max(0, Math.min(50, now - prev));
      prev = now;
      if (transition) {
        const progress = reduced
          ? 1
          : Math.min(1, Math.max(0, (now - transition.start) / 480));
        pos =
          transition.from +
          (transition.to - transition.from) *
            progress *
            progress *
            (3 - 2 * progress);
        if (progress === 1) transition = undefined;
        else schedule();
      } else if (pointer === -1) {
        pos = Math.max(0, Math.min(48, pos + velocity * dt));
        velocity *= Math.exp(-dt / 110);
      }
      let nearest = shown;
      const exact = Math.round(pos);
      if (frames.has(exact)) nearest = exact;
      else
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
      transition = undefined;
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
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(raf);
        raf = velocity = 0;
        pointer = -1;
        return;
      }
      prev = performance.now();
      for (let i = workers; i < 4; i++) void load();
      schedule();
    });
    observer.observe(el);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      closed = true;

      observer.disconnect();
      controller.abort();
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      frames.forEach((frame) => frame.close());
    };
  }, [reduced]);
  return (
    <figure ref={ref} className="orbit">
      <div className="orbit-stage">
        <img
          draggable={false}
          src={orbitUrl(targets[0])}
          fetchPriority="high"
          alt="Bàn phím KEYFORGE 75 Nhôm"
        />
        <canvas aria-hidden="true" />
      </div>
      <figcaption className="flex items-center justify-center gap-5">
        <button aria-label="Góc trước" {...controls(-1)}>
          <ChevronLeft />
        </button>
        <div aria-live="polite">
          {views[view]}
          <div className="dots" aria-hidden="true">
            {views.map((label, i) => (
              <i key={label} className={view === i ? "chosen" : ""} />
            ))}
          </div>
        </div>
        <button aria-label="Góc tiếp theo" {...controls(1)}>
          <ChevronRight />
        </button>
      </figcaption>
    </figure>
  );
}
