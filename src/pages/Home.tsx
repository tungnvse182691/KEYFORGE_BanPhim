import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import Fallback from "../components/ui/Fallback";
const Scene = lazy(() => import("../components/three/Scene"));
const supported = !!document.createElement("canvas").getContext("webgl2");
import Anatomy from "./Anatomy";
export default function Home() {
  const [view, set] = useState(0);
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
        <figure>
          <Fallback>
            {supported ? (
              <Suspense fallback={<Fallback />}>
                <Scene view={view} />
              </Suspense>
            ) : null}
          </Fallback>
          {supported && (
            <figcaption className="flex items-center justify-center gap-5">
              <button
                aria-label="Góc trước"
                onClick={() => set((view + 2) % 3)}
              >
                <ChevronLeft />
              </button>
              <div aria-live="polite">
                {["Góc nghiêng", "Nhìn từ trên", "Góc đối diện"][view]}
                <div className="dots">
                  {[0, 1, 2].map((i) => (
                    <i key={i} className={view === i ? "chosen" : ""} />
                  ))}
                </div>
              </div>
              <button
                aria-label="Góc tiếp theo"
                onClick={() => set((view + 1) % 3)}
              >
                <ChevronRight />
              </button>
            </figcaption>
          )}
        </figure>
      </main>
      <Anatomy supported={supported} />
    </>
  );
}
