import {
  lazy,
  Suspense,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowDown } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Fallback from "../components/ui/Fallback";
import "./anatomy.css";

gsap.registerPlugin(ScrollTrigger);
const Scene = lazy(() => import("../components/three/Scene"));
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

export default function Anatomy({ supported }: { supported: boolean }) {
  const reduce = useSyncExternalStore(subscribe, () => reduced.matches);
  const staticView = reduce || !supported;
  const root = useRef<HTMLElement>(null);
  const progress = useRef(staticView ? 0.8 : 0);
  useLayoutEffect(() => {
    if (staticView) {
      progress.current = 0.8;
      return;
    }
    const section = root.current!;
    const frame = section.querySelector<HTMLElement>(".anatomy-frame")!;
    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section,
          start: () => "top top+=" + parseFloat(getComputedStyle(frame).top),
          end: () => "+=" + (section.offsetHeight - frame.clientHeight),
          invalidateOnRefresh: true,
          scrub: 0.32,
        },
      });
      timeline
        .fromTo(progress, { current: 0 }, { current: 1, duration: 1 }, 0)
        .fromTo(
          ".anatomy-track i",
          { scaleX: 0 },
          { scaleX: 1, duration: 1 },
          0,
        );
      const starts = [0, 0.17, 0.34, 0.535, 0.705, 0.89];
      section.querySelectorAll(".anatomy-copy article").forEach((el, i) => {
        if (i)
          timeline.fromTo(
            el,
            { autoAlpha: 0, y: 18 },
            { autoAlpha: 1, y: 0, duration: 0.035 },
            starts[i],
          );
        if (i < layers.length)
          timeline.to(
            el,
            { autoAlpha: 0, y: -18, duration: 0.035 },
            starts[i + 1] - 0.035,
          );
      });
    }, section);
    return () => ctx.revert();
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
          <article>
            <h2>
              Đến lượt bạn<span>.</span>
            </h2>
            <Link className="btn" to="/studio">
              Tự cấu hình ngay <ArrowUpRight size={19} />
            </Link>
          </article>
        </div>
        <div className="anatomy-model">
          <Fallback>
            {supported && (
              <Suspense fallback={<Fallback />}>
                <Scene mode="scroll" progress={progress} />
              </Suspense>
            )}
          </Fallback>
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
