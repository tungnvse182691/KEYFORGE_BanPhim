import { useState } from "react";

const photos = [
  ["1595225476474-87563907a212", "Phím nhấn nhiều màu", "Bàn phím cơ xám trắng với cụm phím nhiều màu và switch đỏ tháo rời"],
  ["1618384887929-16ec33fab9ef", "Đen và cam", "Bàn phím cơ đen với hai phím cam trên mặt đá sáng"],
  ["1615869442320-fd02a129c77c", "Xanh ngọc", "Cận cảnh cụm phím xanh ngọc trên nền đen"],
  ["1612198188060-c7c2a3b66eae", "Đèn nền xanh", "Ánh sáng xanh giữa các hàng phím cơ màu đen"],
];

export function KeyboardPhotos() {
  const [failed, setFailed] = useState<string[]>([]);
  const available = photos.filter(([id]) => !failed.includes(id));
  if (!available.length) return null;
  return (
    <section className="keyboard-photos" aria-label="Ảnh tham khảo bàn phím cơ">
      <h2>Gợi ý phối màu</h2>
      <p>Ảnh tham khảo từ Unsplash. Màu sắc và bố cục phím của từng mẫu KEYFORGE có thể khác.</p>
      <div>
        {available.map(([id, title, alt]) => (
          <figure key={id}>
            <img
              src={`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&h=560&q=80`}
              alt={alt}
              width={800}
              height={560}
              loading="lazy"
              decoding="async"
              onError={() => setFailed((prev) => [...prev, id])}
            />
            <figcaption>{title}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
