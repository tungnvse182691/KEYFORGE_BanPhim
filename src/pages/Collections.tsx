import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useProducts, usePresets } from "../lib/api";
import {
  configure,
  fromPreset,
  studioProduct,
  switchLabel,
} from "../lib/studio";
import { money } from "../lib/types";
import { ProductCard } from "./Shop";
import { Keyboard } from "../components/ui/Keyboard";
import { KeyboardPhotos } from "../components/ui/KeyboardPhotos";
import { Failure, Loading } from "../components/ui/Feedback";

export function Collections() {
  const products = useProducts();
  return (
    <div className="page collections">
      <div className="collection-head">
        <h2>Sản phẩm nổi bật</h2>
        <Link to="/shop">
          Xem tất cả <ArrowUpRight size={18} />
        </Link>
      </div>
      {products.isPending ? (
        <Loading />
      ) : products.isError ? (
        <Failure error={products.error} retry={products.refetch} />
      ) : products.data.length ? (
        <div className="product-grid">
          {products.data.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <p>Chưa có sản phẩm nổi bật.</p>
      )}
      <KeyboardPhotos />
      <div className="collection-head mt-20">
        <h2>Cấu hình mẫu</h2>
        <Link to="/studio">
          Mở Studio <ArrowUpRight size={18} />
        </Link>
      </div>
      <Presets />
    </div>
  );
}
function Presets() {
  const { data, isPending, error, refetch } = usePresets();
  if (isPending) return <Loading variant="preset" />;
  if (error) return <Failure error={error} retry={refetch} />;
  if (!data?.length) return <p>Chưa có cấu hình mẫu.</p>;
  return (
    <div className="product-grid">
      {data.map((p) => (
        <Link
          className="preset"
          onPointerDown={(e) => {
            if (e.pointerType === "touch") e.currentTarget.dataset.pressed = "";
          }}
          onPointerUp={(e) => {
            delete e.currentTarget.dataset.pressed;
          }}
          onPointerCancel={(e) => {
            delete e.currentTarget.dataset.pressed;
          }}
          onPointerLeave={(e) => {
            delete e.currentTarget.dataset.pressed;
          }}
          to={"/studio?preset=" + encodeURIComponent(p.id)}
          key={p.id}
        >
          <Keyboard product={p} />
          <b>
            {p.name}
            <ArrowUpRight size={18} />
          </b>
          <p>
            {p.layout} · {switchLabel[fromPreset(p).switch]}
          </p>
          <strong>
            {money(studioProduct(configure(fromPreset(p))).price)}
          </strong>
        </Link>
      ))}
    </div>
  );
}
