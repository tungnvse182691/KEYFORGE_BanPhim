import { lazy, Suspense, useState } from "react";
import Fallback from "../components/ui/Fallback";
import { configure, initial } from "../lib/studio";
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

const Scene = lazy(() => import("../components/three/Scene"));
const config = configure({ ...initial, layout: "75%", caseColor: "Bạc mờ" });
const views = ["Góc nghiêng", "Nhìn từ trên", "Góc đối diện"];
function Orbit() {
  const [selection, select] = useState<{ index: number }>();
  const view = selection?.index ?? 0;
  return (
    <figure className="orbit">
      <div className="orbit-stage" aria-label="Bàn phím KEYFORGE 75 Nhôm 3D">
        <Fallback config={config}>
          <Suspense
            fallback={
              <img
                src="/orbit/015.webp"
                alt="Bàn phím KEYFORGE 75 Nhôm"
                draggable={false}
              />
            }
          >
            <Scene mode="hero" config={config} view={selection} />
          </Suspense>
        </Fallback>
      </div>
      <figcaption className="flex items-center justify-center">
        <button
          aria-label="Góc trước"
          onClick={() => select({ index: (view + 2) % 3 })}
        >
          <ChevronLeft />
        </button>
        {views.map((label, index) => (
          <button
            className="orbit-view"
            key={label}
            aria-pressed={index === view}
            onClick={() => select({ index })}
          >
            {label}
          </button>
        ))}
        <button
          aria-label="Góc tiếp theo"
          onClick={() => select({ index: (view + 1) % 3 })}
        >
          <ChevronRight />
        </button>
      </figcaption>
    </figure>
  );
}
