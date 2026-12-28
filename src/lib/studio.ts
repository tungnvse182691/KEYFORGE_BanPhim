import type { Preset, Product } from "./types";

export const bases = { "65%": 2490000, "75%": 2790000, TKL: 3190000 };
export const switches = {
  Linear: "Êm, hành trình mượt và liền mạch.",
  Tactile: "Khấc nhẹ dưới đầu ngón tay khi nhận phím.",
  Clicky: "Khấc rõ, kêu tách theo từng lần nhấn.",
};
export const switchLabel: Record<keyof typeof switches, string> = {
  Linear: "Tuyến tính",
  Tactile: "Xúc giác",
  Clicky: "Có tiếng nhấp",
};
export const cases = {
  Kem: "#e4d9bf",
  Đen: "#252524",
  Xám: "#737579",
  "Xanh rêu": "#5E735A",
  "Cam cháy": "#c45124",
  "Bạc mờ": "#989C9F",
  "Xanh biển": "#457999",
  "Đỏ gạch": "#AC5141",
};
export const palettes = {
  "Kem và cam": ["#f5efdf", "#aaa79e", "#ed5c1d"],
  "Đen và trắng": ["#262627", "#575755", "#faf5ee"],
  "Trắng và xanh": ["#f5f5ed", "#638eae", "#24538b"],
  "Hồng kem": ["#faeadb", "#e6a8ad", "#bf5267"],
  "Kem và rêu": ["#f3eddb", "#869779", "#3f6249"],
  "Kem và nâu": ["#f7e8c8", "#a87c64", "#86422a"],
} as const;
export const controls = {
  dial: "Núm xoay",
  touch: "Dải cảm ứng",
  none: "Không có",
};
export const controlPrice = { dial: 0, touch: 300000, none: -100000 };
export type StudioConfig = {
  control: keyof typeof controls;
  layout: Preset["layout"];
  switch: keyof typeof switches;
  caseColor: keyof typeof cases;
  keycapColor: keyof typeof palettes;
  color: string;
  keys: readonly [string, string, string];
};
export type Choices = Omit<StudioConfig, "color" | "keys">;
export const initial: Choices = {
  control: "dial",
  layout: "65%",
  switch: "Linear",
  caseColor: "Kem",
  keycapColor: "Kem và cam",
};
export function configure(c: Choices): StudioConfig {
  return { ...c, color: cases[c.caseColor], keys: palettes[c.keycapColor] };
}
export function fromPreset(p: Preset): Choices {
  return {
    control: "dial",
    layout: p.layout,
    caseColor: Object.hasOwn(cases, p.caseColor)
      ? (p.caseColor as Choices["caseColor"])
      : initial.caseColor,
    keycapColor: Object.hasOwn(palettes, p.keycapColor)
      ? (p.keycapColor as Choices["keycapColor"])
      : initial.keycapColor,
    switch: /xúc giác|trà xanh|tactile/i.test(p.switch)
      ? "Tactile"
      : /clicky/i.test(p.switch)
        ? "Clicky"
        : "Linear",
  };
}
export function studioDescription(
  p: Pick<Preset, "layout" | "caseColor" | "keycapColor" | "switch"> &
    Pick<Product, "control">,
) {
  return (
    "Layout " +
    p.layout +
    " · Vỏ " +
    p.caseColor +
    " · Keycap " +
    p.keycapColor +
    " · Switch " +
    (Object.hasOwn(switchLabel, p.switch)
      ? switchLabel[p.switch as Choices["switch"]]
      : p.switch) +
    " · Điều khiển: " +
    controls[p.control ?? "dial"]
  );
}
export function studioProduct(c: StudioConfig): Product {
  const { layout, caseColor, keycapColor, color, switch: sw } = c;
  const id = [
    "studio",
    layout.replace("%", ""),
    color.slice(1),
    c.keys[2].slice(1),
    sw,
    ...(c.control === "dial" ? [] : [c.control]),
  ].join("-");
  return {
    id,
    control: c.control,
    layout,
    caseColor,
    keycapColor,
    color,
    switch: sw,
    price:
      bases[layout] + controlPrice[c.control] + (sw === "Linear" ? 0 : 200000),
    name: "KEYFORGE Studio",
    description: studioDescription(c),
    features: ["Vỏ nhôm", "Keycap PBT", switches[sw]],
    stock: 99,
    rating: 0,
    reviews: 0,
  };
}
export function names<T extends object>(obj: T) {
  return Object.keys(obj) as (keyof T & string)[];
}
export function choicesFromId(id: string): Choices | undefined {
  const [prefix, size, shell, accent, sw, control = "dial", extra] =
    id.split("-");
  const layout = names(bases).find((l) => l.replace("%", "") === size);
  const caseColor = names(cases).find((name) => cases[name] === "#" + shell);
  const keycapColor = names(palettes).find(
    (name) => palettes[name][2] === "#" + accent,
  );
  const kind = names(switches).find((s) => s === sw);
  if (
    prefix === "studio" &&
    extra === undefined &&
    (control === "dial" || control === "touch" || control === "none") &&
    layout &&
    caseColor &&
    keycapColor &&
    kind
  )
    return { control, layout, caseColor, keycapColor, switch: kind };
}
export function studioFromId(id: string): Product | undefined {
  const c = choicesFromId(id);
  return c && studioProduct(configure(c));
}
