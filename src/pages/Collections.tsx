import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useProducts, usePresets } from "../lib/api";
import { money } from "../lib/types";
import { ProductCard } from "./Shop";
import { Keyboard } from "../components/ui/Keyboard";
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
function Presets({ selected }: { selected?: string | null }) {
  const { data, isPending, error, refetch } = usePresets();
  if (isPending) return <Loading />;
  if (error) return <Failure error={error} retry={refetch} />;
  if (!data?.length) return <p>Chưa có cấu hình mẫu.</p>;
  const preset = data.find((p) => p.id === selected);
  return (
    <>
      {preset ? (
        <div className="studio-preview">
          <Keyboard product={preset} />
          <div>
            <h2>{preset.name}</h2>
            <p>
              Vỏ {preset.caseColor} · Keycap {preset.keycapColor}
            </p>
            <p>
              Layout {preset.layout} · Switch {preset.switch}
            </p>
            <b>{money(preset.price)}</b>
          </div>
        </div>
      ) : (
        selected && <p>Không tìm thấy cấu hình này. Hãy chọn mẫu khác.</p>
      )}
      <div className="product-grid">
        {data.map((p) => (
          <Link
            className="preset"
            aria-current={p === preset ? "true" : undefined}
            to={"/studio?preset=" + encodeURIComponent(p.id)}
            key={p.id}
          >
            <Keyboard product={p} />
            <b>
              {p.name}
              <ArrowUpRight size={18} />
            </b>
            <p>
              {p.layout} · {p.switch}
            </p>
            <strong>{money(p.price)}</strong>
          </Link>
        ))}
      </div>
    </>
  );
}
export function Studio() {
  const [params] = useSearchParams();
  return (
    <main className="page">
      <h1 className="page-title">
        Studio<span>.</span>
      </h1>
      <p className="mb-8">
        Chọn một cấu hình để xem trước. Tính năng tự phối màu và chọn switch
        đang được phát triển.
      </p>
      <Presets selected={params.get("preset")} />
    </main>
  );
}
