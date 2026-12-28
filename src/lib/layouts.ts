import type { StudioConfig } from "./studio";
type Layout = StudioConfig["layout"];
export type Key = {
  tall?: boolean;
  x: number;
  z: number;
  w: number;
  label: string;
  shade: number;
  index: number;
};

function createLayout(layout: Layout) {
  const wide = layout === "TKL" || layout === "100%",
    compact = layout === "65%" || layout === "60%";
  const mini = layout === "40%",
    small = layout === "60%",
    pad = layout === "96%" || layout === "100%";
  const main = mini ? 12 : small ? 15 : wide ? 18.35 : 16.16;
  const span = main + (pad ? (wide ? 4.4 : 4.12) : 0);
  const keys: Key[] = [];
  function row(z: number, ...parts: string[]) {
    let x = -span / 2;
    for (const part of parts) {
      const [label, width, shade] = part.split(":");
      const w = Number(width || 1);
      if (label !== "_") {
        const tone = shade === "o" ? 2 : shade === "d" ? 1 : 0;
        keys.push({
          x: x + w / 2,
          z: z - (compact ? 0.6 : 0),
          w,
          label,
          shade: tone,
          index: keys.length,
        });
      }
      x += w;
    }
  }
  if (mini) {
    row(-1.5, "Esc:1:o", ..."QWERTYUIOP", "←:1:d");
    row(-0.5, "Tab:1.5:d", ..."ASDFGHJKL", "Enter:1.5:o");
    row(0.5, "Shift:1.5:d", ..."ZXCVBNM", "↑:1:d", "Del:1:d", "Fn:1.5:d");
    row(
      1.5,
      "Ctrl:1.25:d",
      "Alt:1.25:d",
      " :5.5",
      "←:1:d",
      "↓:1:d",
      "→:1:d",
      "◆:1:d",
    );
  } else {
    if (!compact)
      row(
        -2.6,
        "Esc:1:o",
        wide ? "_:1" : "_:0.35",
        ..."F1 F2 F3 F4".split(" "),
        wide ? "_:0.5" : "_:0.25",
        ..."F5 F6 F7 F8".split(" ").map((k) => k + ":1:d"),
        wide ? "_:0.5" : "_:0.25",
        ..."F9 F10 F11 F12".split(" "),
        ...(wide
          ? ["_:0.35", "Prt:1:d", "Scr:1:d", "Pau:1:d"]
          : ["_:0.15", "Del:1:d"]),
      );
    row(
      -1.4,
      compact ? "Esc:1:o" : "`",
      ..."1 2 3 4 5 6 7 8 9 0 - =".split(" "),
      "←:2:d",
      ...(wide
        ? ["_:0.35", "Ins:1:d", "Home:1:d", "PgUp:1:d"]
        : ["_:0.16", compact ? "Del:1:d" : "Home:1:d"]),
    );
    row(
      -0.4,
      "Tab:1.5:d",
      ..."QWERTYUIOP[]",
      "\\:1.5",
      ...(wide
        ? ["_:0.35", "Del:1:d", "End:1:d", "PgDn:1:d"]
        : ["_:0.16", "PgUp:1:d"]),
    );
    row(
      0.6,
      "Caps:1.75:d",
      ..."ASDFGHJKL;'",
      "Enter:2.25:o",
      ...(wide ? [] : ["_:0.16", "PgDn:1:d"]),
    );
    row(
      1.6,
      "Shift:2.25:d",
      ..."ZXCVBNM,./",
      ...(wide
        ? ["Shift:2.75:d", "_:1.35", "↑:1:d"]
        : ["Shift:1.75:d", "↑:1:d", "_:0.16", "End:1:d"]),
    );
    row(
      2.6,
      "Ctrl:1.25:d",
      "◆:1.25:d",
      "Alt:1.25:d",
      " :6.25",
      ...(wide
        ? [
            "Alt:1.25:d",
            "◆:1.25:d",
            "Fn:1.25:d",
            "Ctrl:1.25:d",
            "_:0.35",
            "←:1:d",
            "↓:1:d",
            "→:1:d",
          ]
        : [
            "Alt:1:d",
            "Fn:1:d",
            "Ctrl:1:d",
            "←:1:d",
            "↓:1:d",
            "_:0.16",
            "→:1:d",
          ]),
    );

    if (small) {
      const kept = keys.filter((k) =>
        k.z < 1 ? k.x + k.w / 2 <= 7.501 : k.z < 1.9 ? k.x < 4.6 : k.x < 2,
      );
      keys.splice(0, keys.length, ...kept);
      row(1.6, "_:12.25", "Shift:2.75:d");
      row(2.6, "_:10", "Alt:1.25:d", "Fn:1.25:d", "◆:1.25:d", "Ctrl:1.25:d");
    }
    if (pad) {
      const gap = "_:" + (span - 4);
      row(-1.4, gap, "Num:1:d", "/", "×", "−");
      row(-0.4, gap, "7", "8", "9", "+:1:d");
      row(0.6, gap, "4", "5", "6");
      row(1.6, gap, "1", "2", "3", "Ent:1:o");
      row(2.6, gap, "0:2", ".");
      for (const k of keys)
        if (k.x > span / 2 - 1 && (k.label === "+" || k.label === "Ent")) {
          k.tall = true;
          k.z += 0.5;
        }
    }
  }
  keys.forEach((k, i) => (k.index = i));
  const widths = [...new Set(keys.map((k) => k.w))].map((w) =>
    keys.filter((k) => k.w === w),
  );
  return {
    keys,
    widths,
    width: span + 0.8,
    depth: mini ? 4.8 : compact ? 5.8 : 7,
  };
}
export const layouts = {
  "40%": createLayout("40%"),
  "60%": createLayout("60%"),
  "96%": createLayout("96%"),
  "100%": createLayout("100%"),
  "65%": createLayout("65%"),
  "75%": createLayout("75%"),
  TKL: createLayout("TKL"),
};
