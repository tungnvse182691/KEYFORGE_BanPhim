import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Star,
} from "lucide-react";
import { useProducts, useProduct } from "../lib/api";
import { money, type Product } from "../lib/types";
import { remaining, useCart } from "../store/cart";

import { KeyboardPhotos } from "../components/ui/KeyboardPhotos";
import { Loading, Failure } from "../components/ui/Feedback";
import "./shop.css";

const photoIds: Record<string, string> = {
  nhom: "18382824",
  soi: "18102385",
  reu: "14008190",
  dao: "3829226",
  bien: "18382823",
  than: "18382829",
  cat: "10988699",
  gach: "34877292",
};
function Preview({ product }: { product: Product }) {
  const id = photoIds[product.id];
  const [failed, setFailed] = useState<string>();
  return (
    <div className="board-preview">
      {id && failed !== id ? (
        <img
          loading="lazy"
          decoding="async"
          src={`https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800`}
          alt={`Ảnh minh họa thực tế cho bàn phím cơ ${product.name}`}
          onError={() => setFailed(id)}
        />
      ) : (
        <strong>{product.name}</strong>
      )}
    </div>
  );
}
function Rating({ product }: { product: Product }) {
  return (
    <span className="board-rating">
      <Star aria-label="Đánh giá" size={14} fill="currentColor" />
      {product.rating.toFixed(1).replace(".", ",")}{" "}
      <span>({product.reviews})</span>
    </span>
  );
}
export function ProductCard({ product }: { product: Product }) {
  const add = useCart((s) => s.add);
  const available = useCart((s) => remaining(s.items, product));
  return (
    <article className="board-card">
      <Link to={`/shop/${product.id}`}>
        <Preview product={product} />
        <Rating product={product} />
        <ArrowUpRight className="board-arrow" size={19} />
        <h3>{product.name}</h3>
        <div className="board-meta">
          {product.layout}
          <i />
          Switch {product.switch}
        </div>
      </Link>
      <div className="board-buy">
        <strong>{money(product.price)}</strong>
        <button
          disabled={available <= 0}
          aria-label={
            available > 0 ? "Thêm vào giỏ " + product.name : undefined
          }
          onClick={() => add(product)}
        >
          <Plus size={16} />
          {!product.stock
            ? "Hết hàng"
            : available <= 0
              ? "Đã thêm tối đa"
              : "Thêm vào giỏ"}
        </button>
      </div>
    </article>
  );
}

const ranges = [
  ["Khoảng giá", 0, Infinity],
  ["Dưới 2 triệu", 0, 2000000],
  ["Từ 2 đến dưới 3 triệu", 2000000, 3000000],
  ["Từ 3 đến dưới 4 triệu", 3000000, 4000000],
  ["Từ 4 triệu", 4000000, Infinity],
] as const;
const sorts = ["Sắp xếp", "Giá tăng dần", "Giá giảm dần", "Đánh giá cao nhất"];
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d")
    .trim();
export function Shop() {
  const { data, error, refetch } = useProducts();
  const [initialParams, navigate] = useSearchParams();
  const [params, setParams] = useState(initialParams);
  function update(next: URLSearchParams) {
    setParams(next);
    navigate(next, { replace: true });
  }
  const layout = params.get("layout") || "Tất cả";
  const query = params.get("q") || "";
  const price = Number(params.get("gia"));
  const sort = Number(params.get("sapxep"));
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    update(next);
  }
  const [, min, max] = ranges[price] ?? ranges[0];
  const products = data?.filter(
    (p) =>
      (layout === "Tất cả" || layout === p.layout) &&
      p.price >= min &&
      p.price < max &&
      normalize(p.name).includes(normalize(query)),
  );
  if (sort === 1 || sort === 2)
    products?.sort((a, b) => (a.price - b.price) * (sort === 1 ? 1 : -1));
  if (sort === 3)
    products?.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
  return (
    <main className="page">
      <div className="catalog-intro">
        <div className="catalog-heading">
          <h1 className="page-title">
            Cửa hàng<span>.</span>
          </h1>
          <span aria-live="polite">{products && `${products.length} mẫu`}</span>
        </div>
        <label className="catalog-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Tìm theo tên bàn phím"
            aria-label="Tìm theo tên bàn phím"
            value={query}
            onChange={(e) => change("q", e.target.value)}
          />
        </label>
      </div>
      <div className="catalog-tools">
        <div role="group" aria-label="Layout" className="catalog-layout">
          {["Tất cả", "65%", "75%", "TKL"].map((l) => (
            <button
              key={l}
              aria-pressed={layout === l}
              onClick={() => change("layout", l === "Tất cả" ? "" : l)}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="catalog-selects">
          <label>
            <select
              aria-label="Khoảng giá"
              value={ranges[price] ? price : 0}
              onChange={(e) => change("gia", e.target.value)}
            >
              {ranges.map(([label], i) => (
                <option key={i} value={i}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </label>
          <label>
            <select
              aria-label="Sắp xếp"
              value={sorts[sort] ? sort : 0}
              onChange={(e) => change("sapxep", e.target.value)}
            >
              {sorts.map((label, i) => (
                <option key={i} value={i}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </label>
        </div>
      </div>
      {error ? (
        <Failure error={error} retry={refetch} />
      ) : !products ? (
        <Loading count={8} />
      ) : products.length ? (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="catalog-empty" role="status">
          <h2>
            {data?.length
              ? "Không tìm thấy bàn phím phù hợp"
              : "Chưa có sản phẩm"}
          </h2>
          {data?.length ? (
            <button
              className="btn secondary"
              onClick={() => update(new URLSearchParams())}
            >
              Xóa bộ lọc
            </button>
          ) : (
            <button className="btn secondary" onClick={() => refetch()}>
              Thử lại
            </button>
          )}
        </div>
      )}
      {!!products?.length && <KeyboardPhotos />}
    </main>
  );
}
export function ProductDetail() {
  const { id = "" } = useParams();
  const { data, error, refetch } = useProduct(id);
  return (
    <main className="page">
      <Link className="board-back" to="/shop">
        <ArrowLeft size={18} /> Cửa hàng
      </Link>
      {error ? (
        <Failure error={error} retry={refetch} />
      ) : data ? (
        <Detail key={id} product={data} />
      ) : (
        <Loading variant="detail" />
      )}
      {data && !error && <KeyboardPhotos />}
    </main>
  );
}
function Detail({ product }: { product: Product }) {
  const add = useCart((s) => s.add);
  const available = useCart((s) => remaining(s.items, product));
  const [selected, setQuantity] = useState(1);
  const quantity = Math.max(0, Math.min(selected, available));
  return (
    <div className="board-detail">
      <div>
        <Preview product={product} />
        <p className="mt-3 text-center text-sm">Ảnh minh họa thực tế</p>
      </div>
      <div className="board-info">
        <Rating product={product} />
        <h1 className="page-title">{product.name}</h1>
        <strong>{money(product.price)}</strong>
        <p>{product.description}</p>
        <dl>
          {Object.entries({
            Layout: product.layout,
            Switch: product.switch,
            "Màu vỏ": product.caseColor,
            "Màu keycap": product.keycapColor,
          }).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <ul>
          {product.features.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <span>
          {!product.stock
            ? "Hết hàng"
            : available <= 0
              ? "Đã thêm số lượng tối đa vào giỏ"
              : `Có thể thêm ${available} sản phẩm`}
        </span>
        <div className="board-controls">
          <div>
            <button
              aria-label="Giảm số lượng"
              disabled={quantity <= 1}
              onClick={() => setQuantity(quantity - 1)}
            >
              <Minus size={16} />
            </button>
            <output aria-label="Số lượng">{quantity}</output>
            <button
              aria-label="Tăng số lượng"
              disabled={quantity >= available}
              onClick={() => setQuantity(quantity + 1)}
            >
              <Plus size={16} />
            </button>
          </div>
          <button
            className="btn"
            disabled={available <= 0}
            onClick={() => add(product, quantity)}
          >
            <ShoppingBag size={17} />
            Thêm vào giỏ
          </button>
        </div>
        <Link className="btn secondary" to={`/studio?product=${product.id}`}>
          Tự cấu hình bản của bạn <ArrowUpRight size={18} />
        </Link>
      </div>
    </div>
  );
}
