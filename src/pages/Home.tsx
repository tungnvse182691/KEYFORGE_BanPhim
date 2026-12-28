import { useEffect, useRef, useSyncExternalStore } from "react";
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
function orbitUrl(n: number) {
  return "/orbit/" + String(n).padStart(3, "0") + ".webp";
}
function Orbit() {
  const reduced = useSyncExternalStore(subscribe, () => motion.matches);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (reduced) return;
    const el = ref.current!,
      img = el.querySelector("img")!;
    let pos = 15,
      velocity = 0,
      lastX = 0,
      lastTime = 0,
      auto = true,
      pointer = -1,
      raf = 0,
      closed = false,
      display = 15;
    const frames = new Map<number, HTMLImageElement>();
    const queue = Array.from({ length: 49 }, (_, i) => i).sort(
      (a, b) => Math.abs(a - 15) - Math.abs(b - 15),
    );
    function load() {
      if (closed || !queue.length) return;
      const index = queue.shift()!;
      const frame = new Image();
      frame.onload = () => {
        frames.set(index, frame);
        draw();
        load();
      };
      frame.onerror = load;
      frame.src = orbitUrl(index);
    }
    function draw() {
      if (closed) return;
      let nearest = display;
      for (const n of frames.keys())
        if (Math.abs(n - pos) < Math.abs(nearest - pos)) nearest = n;
      if (nearest !== display) {
        display = nearest;
        img.src = orbitUrl(display);
      }
    }
    function moveTo(n: number) {
      pos = Math.max(0, Math.min(48, n));
      draw();
    }
    const start = performance.now();
    let prev = start;
    function tick(now: number) {
      const dt = Math.min(50, now - prev);
      prev = now;
      if (auto) moveTo(15 + 4 * Math.sin((now - start) / 1750));
      else {
        moveTo(pos + velocity * dt);
        velocity *= Math.exp(-dt / 110);
        if (Math.abs(velocity) < 0.0005) return;
      }
      raf = requestAnimationFrame(tick);
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return;
      auto = false;
      cancelAnimationFrame(raf);
      pointer = e.pointerId;
      el.setPointerCapture(pointer);
      velocity = 0;
      lastX = e.clientX;
      lastTime = e.timeStamp;
      el.style.removeProperty("--tilt");
    }
    function move(e: PointerEvent) {
      if (e.pointerId !== pointer) {
        if (e.pointerType === "mouse" && pointer === -1)
          el.style.setProperty(
            "--tilt",
            ((e.clientX - el.getBoundingClientRect().left) / el.clientWidth -
              0.5) *
              3 +
              "deg",
          );
        return;
      }
      const delta = ((e.clientX - lastX) * 58) / el.clientWidth;
      velocity = Math.max(
        -0.045,
        Math.min(0.045, delta / Math.max(8, e.timeStamp - lastTime)),
      );
      moveTo(pos + delta);
      lastX = e.clientX;
      lastTime = e.timeStamp;
    }
    function up(e: PointerEvent) {
      if (pointer !== e.pointerId) return;
      pointer = -1;
      prev = performance.now();
      if (e.type === "pointerup" && e.timeStamp - lastTime < 90)
        raf = requestAnimationFrame(tick);
    }
    load();
    load();
    load();
    raf = requestAnimationFrame(tick);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      closed = true;
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      img.src = orbitUrl(15);
    };
  }, [reduced]);
  return (
    <figure
      ref={ref}
      className="orbit"
      onPointerLeave={(e) => e.currentTarget.style.removeProperty("--tilt")}
    >
      <img
        draggable={false}
        src={orbitUrl(15)}
        fetchPriority="high"
        alt="Bàn phím KEYFORGE màu kem với phím nhấn cam"
      />
      {!reduced && <figcaption>↔　Kéo để xoay</figcaption>}
    </figure>
  );
}
