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
        <figure
          onPointerMove={(e) => {
            if (
              e.pointerType !== "mouse" ||
              matchMedia("(prefers-reduced-motion: reduce)").matches
            )
              return;
            const rect = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty(
              "--tilt",
              ((e.clientX - rect.left) / rect.width - 0.5) * 3 + "deg",
            );
          }}
          onPointerLeave={(e) => e.currentTarget.style.removeProperty("--tilt")}
        >
          <img
            src="/cinema/000.webp"
            fetchPriority="high"
            alt="Bàn phím KEYFORGE màu kem với phím nhấn cam"
          />
        </figure>
      </main>
      <Anatomy />
    </>
  );
}
