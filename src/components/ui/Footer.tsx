import { useState } from "react";
import { topics } from "../../lib/support";
import { Link } from "react-router-dom";
import "./footer.css";

export function Brand() {
  return (
    <Link className="brand inline-flex items-center" to="/">
      <img src="/k.svg" width="36" height="36" alt="" />
      KEYFORGE
    </Link>
  );
}
const social = {
  Facebook: (
    <path d="M14 22V13h3l.5-4H14V7q0-2 2-2h2V2h-3q-5 0-5 5v2H7v4h3v9Z" />
  ),
  Instagram: (
    <>
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle
        cx="12"
        cy="12"
        r="4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="17.5" cy="6.5" r="1.2" />
    </>
  ),
  YouTube: (
    <path
      fillRule="evenodd"
      d="M6 5h12q5 0 5 5v4q0 5-5 5H6q-5 0-5-5v-4q0-5 5-5Zm4 3v8l7-4Z"
    />
  ),
  TikTok: (
    <path d="M13 2h4q0 5 5 5v4q-3 0-5-2v6a7 7 0 1 1-8-7v4a3 3 0 1 0 4 3Z" />
  ),
};
export function Footer() {
  const [channel, setChannel] = useState("");
  return (
    <footer className="shop-footer">
      <div>
        <Brand />
        <p>Bàn phím cơ tùy chỉnh cho từng góc làm việc và từng cách gõ.</p>
        <div className="socials">
          {Object.entries(social).map(([name, icon]) => (
            <button
              key={name}
              aria-label={name}
              onClick={() => setChannel(name)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden
              >
                {icon}
              </svg>
            </button>
          ))}
        </div>
        <p role="status">
          {channel &&
            channel +
              " chỉ là trang mẫu dựng thử. Vui lòng gọi số liên hệ bên dưới để được hỗ trợ."}
        </p>
      </div>
      <div>
        <h2>Mua sắm</h2>
        <Link to="/">Trang chủ</Link>
        <Link to="/shop">Cửa hàng</Link>
        <Link to="/studio">Studio</Link>
        <Link to="/cart">Giỏ hàng</Link>
      </div>
      <div>
        <h2>Hỗ trợ</h2>
        {topics.map(([id, label]) => (
          <Link key={id} to={"/ho-tro#" + id}>
            {label}
          </Link>
        ))}
      </div>
      <div>
        <h2>Liên hệ</h2>
        <a className="hotline" href="tel:09013385264">
          0901 338 5264
        </a>
        <address>
          A12 khu dân cư Tân Tiến, phường Tân Thới Hiệp, Quận 12, TP. Hồ Chí
          Minh
        </address>
        <p>8:00 - 21:00 hằng ngày</p>
      </div>
      <div className="credits">
        <span>© 2026 KEYFORGE. Bảo lưu mọi quyền.</span>
        <span>Dữ liệu sản phẩm là dữ liệu mẫu.</span>
        <span>Ảnh minh họa: Unsplash/Pexels</span>
      </div>
    </footer>
  );
}
