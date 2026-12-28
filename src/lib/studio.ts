import type { Preset, Product } from "./types";

export const bases = {
  "40%": 1790000,
  "60%": 2190000,
  "65%": 2490000,
  "75%": 2790000,
  TKL: 3190000,
  "96%": 3490000,
  "100%": 3790000,
};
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
export const materials = { aluminum: "Nhôm", plastic: "Nhựa", wood: "Gỗ" };
export const rests = {
  off: "Không có",
  wood: "Kê tay gỗ",
  leather: "Kê tay da",
};
export const displays = { off: "Không có", on: "Màn hình nhỏ" };
export const profiles = { low: "Thấp", medium: "Vừa", high: "Cao" };
const defaults = {
  material: "aluminum",
  rest: "off",
  display: "off",
  profile: "medium",
} as const;
export type StudioConfig = {
  material: keyof typeof materials;
  rest: keyof typeof rests;
  display: keyof typeof displays;
  profile: keyof typeof profiles;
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
  ...defaults,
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
    ...defaults,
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
    Pick<Product, "control" | "material" | "display" | "rest" | "profile">,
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
    controls[p.control ?? "dial"] +
    " · Chất liệu: " +
    materials[p.material ?? "aluminum"] +
    " · Màn hình: " +
    (p.display === "on" ? "Có" : "Không") +
    " · Kê tay: " +
    (p.rest === "off" || !p.rest ? "Không" : p.rest === "wood" ? "Gỗ" : "Da") +
    " · Độ cao: " +
    profiles[p.profile ?? "medium"]
  );
}
export function breakdown(c: Choices): [string, number][] {
  return [
    ["Bố cục " + c.layout, bases[c.layout]],
    [
      "Vỏ " + materials[c.material],
      { aluminum: 0, plastic: -400000, wood: 600000 }[c.material],
    ],
    ["Switch " + switchLabel[c.switch], c.switch === "Linear" ? 0 : 200000],
    ["Điều khiển · " + controls[c.control], controlPrice[c.control]],
    ["Màn hình nhỏ", c.display === "on" ? 500000 : 0],
    [
      "Kê tay · " +
        (c.rest === "off" ? "Không có" : c.rest === "wood" ? "Gỗ" : "Da"),
      { off: 0, wood: 350000, leather: 450000 }[c.rest],
    ],
  ];
}
export function studioProduct(c: StudioConfig): Product {
  const { layout, caseColor, keycapColor, color, switch: sw } = c;
  const id = [
    "studio",
    layout.replace("%", ""),
    color.slice(1),
    c.keys[2].slice(1),
    sw,
    ...(names(defaults).some((k) => c[k] !== defaults[k])
      ? [c.control, c.material, c.rest, c.display, c.profile]
      : c.control === "dial"
        ? []
        : [c.control]),
  ].join("-");
  return {
    id,
    control: c.control,
    material: c.material,
    rest: c.rest,
    display: c.display,
    profile: c.profile,
    layout,
    caseColor,
    keycapColor,
    color,
    switch: sw,
    price: breakdown(c).reduce((sum, [, price]) => sum + price, 0),
    name: "KEYFORGE Studio",
    description: studioDescription(c),
    features: ["Vỏ " + materials[c.material], "Keycap PBT", switches[sw]],
    stock: 99,
    rating: 0,
    reviews: 0,
  };
}
export function names<T extends object>(obj: T) {
  return Object.keys(obj) as (keyof T & string)[];
}
export function choicesFromId(id: string): Choices | undefined {
  const [
    prefix,
    size,
    shell,
    accent,
    sw,
    control = "dial",
    material = "aluminum",
    rest = "off",
    display = "off",
    profile = "medium",
    extra,
  ] = id.split("-");
  const layout = names(bases).find((l) => l.replace("%", "") === size);
  const caseColor = names(cases).find((name) => cases[name] === "#" + shell);
  const keycapColor = names(palettes).find(
    (name) => palettes[name][2] === "#" + accent,
  );
  const kind = names(switches).find((s) => s === sw);
  if (
    prefix === "studio" &&
    extra === undefined &&
    (material === "aluminum" ||
      material === "wood" ||
      material === "plastic") &&
    (rest === "off" || rest === "wood" || rest === "leather") &&
    (display === "on" || display === "off") &&
    (profile === "low" || profile === "medium" || profile === "high") &&
    (control === "dial" || control === "touch" || control === "none") &&
    layout &&
    caseColor &&
    keycapColor &&
    kind
  )
    return {
      material,
      rest,
      display,
      profile,
      control,
      layout,
      caseColor,
      keycapColor,
      switch: kind,
    };
}
export function studioFromId(id: string): Product | undefined {
  const c = choicesFromId(id);
  return c && studioProduct(configure(c));
}
