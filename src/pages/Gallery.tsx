import { useRef, useState } from "react";
import type { Product } from "../lib/types";

const photos = {
  nhom: ["18382824", "Bàn phím hai tông màu trên nền nâu"],
  soi: ["18102385", "Bàn phím trắng cùng các phím rời"],
  reu: ["14008190", "Bàn phím đỏ trắng trên tấm lót họa tiết"],
  dao: ["3829226", "Góc nghiêng bàn phím trên bàn làm việc"],
  bien: ["18382823", "Góc nhìn chéo từ trên xuống"],
  than: ["18382829", "Cận cảnh cụm phím bên phải"],
  cat: ["10988699", "Bề mặt phím màu kem và xám"],
  gach: ["34877292", "Chi tiết phím nhấn màu cam"],
};
type Model = keyof typeof photos;
const angles: Record<Model, Model[]> = {
  nhom: ["than", "bien", "cat"],
  soi: ["cat", "dao", "than"],
  reu: ["gach", "cat", "dao"],
  dao: ["than", "gach", "soi"],
  bien: ["nhom", "than", "dao"],
  than: ["bien", "gach", "cat"],
  cat: ["soi", "gach", "bien"],
  gach: ["cat", "dao", "nhom"],
};
function url(id: string, width: number) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;
}
export function Preview({ product }: { product: Product }) {
  const id = photos[product.id as Model]?.[0];
  const [failed, setFailed] = useState<string>();
  return (
    <div className="board-preview">
      {id && failed !== id ? (
        <img
          loading="lazy"
          decoding="async"
          src={url(id, 800)}
          alt={`Ảnh minh họa thực tế cho bàn phím cơ ${product.name}`}
          onError={() => setFailed(id)}
        />
      ) : (
        <strong>{product.name}</strong>
      )}
    </div>
  );
}

export function Gallery({ product }: { product: Product }) {
  const model = product.id as Model;
  const [index, select] = useState(0);
  const [failed, fail] = useState<string[]>([]);
  const start = useRef<{ x: number; y: number } | null>(null);
  if (!Object.hasOwn(angles, model)) return <Preview product={product} />;
  const images = [model, ...angles[model]].map((key) => photos[key]);
  const [id, alt] = images[index];
  return (
    <section className="gallery" aria-label="Thư viện ảnh sản phẩm">
      <div
        className="gallery-main"
        onTouchStart={(e) => {
          const t = e.touches[0];
          start.current =
            e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const origin = start.current;
          start.current = null;
          if (!origin) return;
          const t = e.changedTouches[0],
            dx = t.clientX - origin.x;
          if (
            Math.abs(dx) > 45 &&
            Math.abs(dx) > Math.abs(t.clientY - origin.y)
          )
            select((index + (dx < 0 ? 1 : -1) + images.length) % images.length);
        }}
        onTouchCancel={() => {
          start.current = null;
        }}
      >
        {failed.includes(id) ? (
          <strong>{product.name}</strong>
        ) : (
          <img
            key={id}
            src={url(id, 1600)}
            srcSet={`${url(id, 800)} 800w, ${url(id, 1600)} 1600w`}
            sizes="(max-width: 850px) 92vw, (max-width: 1320px) 48vw, 625px"
            alt={product.name + " · " + alt}
            onError={() => fail((old) => [...old, id])}
          />
        )}
      </div>
      <div className="gallery-strip">
        {images.map(([photo, label], i) => (
          <button
            key={photo}
            aria-pressed={i === index}
            aria-label={`Ảnh ${i + 1} · ${label}`}
            onClick={() => select(i)}
          >
            <img
              src={url(photo, 320)}
              alt=""
              onError={(e) => {
                e.currentTarget.hidden = true;
              }}
            />
            <span>Ảnh {i + 1}</span>
          </button>
        ))}
      </div>
      <p>
        Ảnh minh họa thực tế từ Pexels, màu sắc thực tế có thể khác đôi chút.
      </p>
    </section>
  );
}
