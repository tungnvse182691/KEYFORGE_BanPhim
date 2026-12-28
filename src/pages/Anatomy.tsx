import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { ArrowDown } from "lucide-react";
import "./anatomy.css";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function subscribe(update: () => void) {
  reduced.addEventListener("change", update);
  return () => reduced.removeEventListener("change", update);
}
const layers = [
  ["Keycap PBT", "Chạm là biết khác."],
  ["Tấm nhôm", "Cứng cáp, gõ đầm tay."],
  ["Switch", "Ba cảm giác gõ, một lựa chọn của bạn."],
  ["Bảng mạch", "Mạch in phủ xanh, hàn chắc từng điểm."],
  ["Vỏ nhôm", "Nguyên khối, nặng tay, bền bỉ."],
];

export default function Anatomy() {
  const staticView = useSyncExternalStore(subscribe, () => reduced.matches);
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (staticView) return;
    const section = root.current!;
    const frame = section.querySelector<HTMLElement>(".anatomy-frame")!;
    const canvas = section.querySelector("canvas")!;
    const ctx = canvas.getContext("2d")!;
    const loading = section.querySelector<HTMLElement>(".anatomy-model small")!;
    const track = section.querySelector<HTMLElement>(".anatomy-track i")!;
    const copy = section.querySelectorAll<HTMLElement>("article");
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const step =
      connection?.saveData || connection?.effectiveType?.includes("2g")
        ? 4
        : matchMedia("(max-width:767px)").matches
          ? 3
          : 1;
    const ready = new Map<number, HTMLImageElement>();
    // Cover the whole timeline first, then fill the gaps in progressively finer passes.
    const pending = new Set<number>();
    for (let stride = 96; stride >= 1; stride = Math.floor(stride / 2)) {
      for (let i = 0; i <= 96; i += stride) if (i % step === 0) pending.add(i);
    }
    let target = 0,
      shown = 0,
      raf = 0,
      closed = false,
      visible = false,
      active = 0;
    function paint() {
      if (!visible) return;
      let nearest = shown;
      for (const index of ready.keys())
        if (
          nearest < 0 ||
          Math.abs(target - index) < Math.abs(target - nearest)
        )
          nearest = index;
      if (nearest !== shown) {
        ctx.drawImage(ready.get(nearest)!, 0, 0);
        shown = nearest;
      }
    }
    function load() {
      if (!visible || closed) return;
      while (active < 3 && pending.size) {
        const index = pending.has(target)
          ? target
          : pending.values().next().value!;
        pending.delete(index);
        const img = new Image();
        active++;
        img.fetchPriority = index === 0 ? "high" : "low";
        img.src = "/cinema/" + String(index).padStart(3, "0") + ".webp";
        img.decode().then(
          () => finish(true),
          () => finish(false),
        );
        function finish(ok: boolean) {
          if (closed) return;
          active--;
          if (ok) ready.set(index, img);
          paint();
          load();
        }
      }
      if (!active) loading.hidden = true;
    }
    function update() {
      raf = 0;
      const p = Math.max(
        0,
        Math.min(
          1,
          (parseFloat(getComputedStyle(frame).top) -
            section.getBoundingClientRect().top) /
            (section.offsetHeight - frame.clientHeight),
        ),
      );
      target = Math.round((p * 96) / step) * step;
      track.style.transform = "scaleX(" + p + ")";
      copy.forEach((el, i) => {
        const d = p * 4 - i;
        el.style.visibility = Math.round(p * 4) === i ? "visible" : "hidden";
        el.style.opacity = String(
          Math.min(1, Math.max(0.15, (0.55 - Math.abs(d)) * 5)),
        );
        el.style.transform = "translateY(" + -d * 26 + "px)";
      });
      paint();
    }
    function schedule() {
      if (visible && !raf) raf = requestAnimationFrame(update);
    }
    const timer = setTimeout(() => {
      loading.hidden = !active;
    }, 1200);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        update();
        load();
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    observer.observe(section);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      closed = true;
      observer.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      copy.forEach((el) => el.removeAttribute("style"));
    };
  }, [staticView]);
  return (
    <section
      ref={root}
      className={"anatomy" + (staticView ? " static-view" : "")}
      aria-label="Năm lớp bàn phím"
    >
      <div className="anatomy-frame">
        <div className="anatomy-copy">
          {layers.map(([title, text], i) => (
            <article key={title}>
              <small>
                0{i + 1} <span>/ 05</span>
              </small>
              <h2>{title}</h2>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <div className="anatomy-model">
          <img
            src={staticView ? "/cinema/096.webp" : "/cinema/000.webp"}
            alt={staticView ? "Năm lớp bàn phím KEYFORGE" : "Bàn phím KEYFORGE"}
          />
          {!staticView && (
            <>
              <canvas width="1440" height="1080" aria-hidden="true" />
              <small hidden>Đang tải hình…</small>
            </>
          )}
        </div>
        {!staticView && (
          <div className="anatomy-foot">
            <ArrowDown size={17} /> Cấu tạo bàn phím{" "}
            <div className="anatomy-track">
              <i />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
