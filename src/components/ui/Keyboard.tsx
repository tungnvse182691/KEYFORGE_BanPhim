import { palettes } from "../../lib/studio";
import type { Product } from "../../lib/types";

const rows = [
  "Esc 1 2 3 4 5 6 7 8 9 0 - = ←",
  "Tab Q W E R T Y U I O P [ ] /",
  "Caps A S D F G H J K L ; ' Enter",
  "Shift Z X C V B N M , . / Shift ↑",
  "Ctrl Win Alt _ Alt Fn ← ↓ →",
];
const widths = [
  [1, 2],
  [1.5, 1.5],
  [1.75, 2.25],
  [2.25, 1.75, 1],
  [1.25, 1.25, 1.25, 6.25],
];
export function Keyboard({
  product,
}: {
  product: Pick<Product, "color" | "layout" | "keycapColor">;
}) {
  const { color, layout } = product;
  const palette = Object.hasOwn(palettes, product.keycapColor)
    ? palettes[product.keycapColor as keyof typeof palettes]
    : undefined;
  const dark = /xám|đen|than|đêm|mực|sẫm/i.test(product.keycapColor);
  const accentColor = /rêu|xanh|nâu/.test(product.keycapColor)
    ? color
    : "#ee6728";
  const fn = layout !== "65%";
  const wide = layout === "TKL";
  const keys = fn
    ? ["Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Del", ...rows]
    : rows;
  const w = wide ? 392 : 343;
  return (
    <svg
      viewBox={`0 0 ${w} ${fn ? 134 : 115}`}
      width="100%"
      role="img"
      aria-label={`Bàn phím ${layout}, keycap ${product.keycapColor}`}
      style={{ filter: "drop-shadow(0 9px 6px #28180c35)" }}
    >
      <rect y="4" width={w} height={fn ? 129 : 110} rx="8" fill="#352f29" />
      <rect width={w} height={fn ? 129 : 110} rx="8" fill={color} />
      <rect
        x="7"
        y="7"
        width={w - 14}
        height={fn ? 115 : 96}
        rx="4"
        fill="#201d1bb3"
      />
      {keys.map((row, i) => {
        const r = i - Number(fn);
        let x = 9;
        const labels = row.split(" ");
        if (fn && r === 0) labels[0] = "~";
        if (wide && r === 4) labels.splice(-3, 3, "Ctrl", "Win", "Fn");
        if (wide && r === 3) labels[labels.length - 1] = "Fn";
        const sizes = widths[r] ?? [];
        const extra = wide
          ? [
              ["Pr", "Sc", "Pa"],
              ["Ins", "Hm", "Pg"],
              ["Del", "End", "Pg"],
              [],
              ["", "↑"],
              ["←", "↓", "→"],
            ][i]
          : [["●", "Del", "Pg", "Pg", "End", ""][r + 1]];
        return [...labels, ...extra].map((label, j) => {
          const side = j >= labels.length;
          if (j === labels.length) x = wide ? 323 : 310;
          const size = side
            ? 1
            : r === -1
              ? 15 / 14
              : r === 4
                ? (sizes[j] ?? 1)
                : j === 0
                  ? sizes[0]
                  : j > labels.length - sizes.length
                    ? sizes[j - labels.length + sizes.length]
                    : 1;
          const width = size * 20 - 1.4;
          const left = x;
          x += size * 20;
          const accent =
            (j === 0 && i === 0) || label === "Enter" || label === "●";
          const mod =
            label.length > 1 || side || (r === 4 && label !== "_") || r === -1;
          const shade = palette?.[accent ? 2 : mod ? 1 : 0];
          const ink = shade
            ? parseInt(shade.slice(3, 5), 16) > 145
              ? "#302d29"
              : "#fff8ee"
            : dark || accent
              ? "#fff8ee"
              : "#302d29";
          return (
            label && (
              <g
                key={i + "-" + j}
                transform={`translate(${left} ${9 + 18.8 * i})`}
              >
                <rect
                  width={width}
                  height="18"
                  rx="2.6"
                  fill={
                    shade ??
                    (accent
                      ? "#ea6023"
                      : dark
                        ? mod
                          ? "#635f5a"
                          : "#383736"
                        : mod
                          ? "#c4bfb3"
                          : "#f7f1e5")
                  }
                />
                <rect width={width} height="18" rx="2.6" fill="#211e1930" />
                <rect
                  x="1"
                  y=".5"
                  width={width - 2}
                  height="14.7"
                  rx="2.3"
                  fill={
                    shade ??
                    (accent
                      ? accentColor
                      : dark
                        ? mod
                          ? "#635f5a"
                          : "#383736"
                        : mod
                          ? "#d4cfc3"
                          : "#fffaf0")
                  }
                />
                <text
                  x={width / 2}
                  y="10"
                  fill={ink}
                  textAnchor="middle"
                  fontSize="5.4"
                  fontWeight="600"
                >
                  {label === "_" ? "" : label}
                </text>
              </g>
            )
          );
        });
      })}
    </svg>
  );
}
