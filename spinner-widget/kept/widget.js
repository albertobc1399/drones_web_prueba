const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const INK = P("#14203D", "#EEF2FF"), WELL = P("#DCE5F7", "#212B45"), ACCENT = P("#2E5BD8", "#8FB0FF"), INK25 = { color: INK, opacity: 0.25 };
const BLUE = P("#2E5BD8", "#2F5AD0"), CAP = P("#4670E2", "#466CDA"), STEEL = "#15171C", RIM = "#454B59";   // the toy in the photo: blue body, black bearings
const { t, second, box, root: base } = system({ ground: P("#EEF3FC", "#121A2E"), well: WELL, ink: INK, gray: P("#14203DBF", "#EEF2FFB8"), accent: ACCENT, muted: P("#14203DB8", "#EEF2FF9E") });

// dates, from start.js
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// the spinner: 3 lobes and a hub as ONE Path, bearings on top
const ANG = [-90, 30, 150].map(a => a * Math.PI / 180);
const PTS = ANG.map(a => [0.5 + 0.31 * Math.cos(a), 0.5 + 0.31 * Math.sin(a)]);
const BODY = (() => { const d = [];
  for (const [x, y, r] of [...PTS.map(p => [...p, 0.185]), [0.5, 0.5, 0.22]]) d.push(["M", x + r, y], ["A", x, y, r, 0, 360], ["Z"]);
  for (const [x, y] of PTS) d.push(["M", x + 0.085, y], ["A", x, y, 0.085, 360, 0], ["Z"]);   // the open hole of each bearing, drawn the other way: a cut-out
  return d; })();
const ring = (r1, r2) => PTS.flatMap(([x, y]) => [["M", x + r2, y], ["A", x, y, r2, 0, 360], ["Z"], ["M", x + r1, y], ["A", x, y, r1, 360, 0], ["Z"]]);   // 3 flat rings as ONE Path
const RINGS = ring(0.085, 0.14), RIMS = ring(0.094, 0.1);
const spinner = (ctx, D) => ZStack({ width: D, height: D },
  ZStack({ width: D, height: D, rotation: ctx.state.angle, animation: { curve: "easeOut", duration: 2, value: ctx.state.angle } },
    Path({ d: BODY, fill: BLUE, width: D, height: D, label: "Fidget spinner" }), Path({ d: RINGS, fill: STEEL, width: D, height: D }), Path({ d: RIMS, fill: RIM, width: D, height: D })),
  Button({ action: "spin", style: "plain" }, ZStack({ width: Math.max(32, 0.34 * D), height: Math.max(32, 0.34 * D), label: "Girar el spinner" },
    Circle({ fill: CAP, width: 0.3 * D, height: 0.3 * D }))));

const todayOf = ctx => dayOf(ctx.now, ctx.timeZone);
const big = (ctx, n) => new Intl.NumberFormat(ctx.locale, { notation: n >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);
const bestDay = ctx => ctx.state.bestDay ?? Math.max(0, ...Object.values(ctx.state.days));   // older versions kept no bestDay: take it from the log
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const giros = n => (n === 1 ? " giro" : " giros");

const week = (ctx, h, labels) => { const today = todayOf(ctx), days = Array.from({ length: 7 }, (_, i) => today - 6 + i), vals = days.map(d => ctx.state.days[d] || 0), max = Math.max(1, ...vals), w = 10;
  const sum = vals.reduce((a, b) => a + b, 0);
  return ZStack({ maxWidth: "infinity", label: vals[6] + giros(vals[6]) + " hoy, " + sum + giros(sum) + " en 7 días" }, HStack({ spacing: 0, maxWidth: "infinity" }, days.map((d, i) => VStack({ spacing: 4, maxWidth: "infinity" },
    ZStack({ align: "bottom", width: w, height: h }, Capsule({ fill: vals[i] > 0 || d === today ? ACCENT : INK25, width: w, height: Math.max(w, vals[i] / max * h) })),
    labels ? t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, d === today ? "semibold" : "regular", { color: d === today ? INK : { color: INK, opacity: 0.6 } }) : null)))); };
const lines = ctx => { const s = ctx.state;
  return [second("Total " + big(ctx, s.total) + giros(s.total), 13, { contentTransition: "numericText" }), second("Mejor día " + bestDay(ctx) + giros(bestDay(ctx)), 13, { contentTransition: "numericText" })]; };
const stacked = ctx => { const s = ctx.state;
  return [VStack({ align: "leading", spacing: 2 }, second("Total", 13), t(big(ctx, s.total) + giros(s.total), 15, "semibold", { minScale: 0.8, contentTransition: "numericText" })),
    VStack({ align: "leading", spacing: 2 }, second("Mejor día", 13), t(bestDay(ctx) + giros(bestDay(ctx)), 15, "semibold", { minScale: 0.8, contentTransition: "numericText" }))]; };
const hero = ctx => { const n = ctx.state.days[todayOf(ctx)] || 0;
  return VStack({ align: "leading", spacing: 2 }, second("Giros hoy", 15), t(n, 34, "bold", { contentTransition: "numericText", accentable: true })); };
const stats = ctx => HStack({ align: "bottom", height: 61, maxWidth: "infinity" }, hero(ctx), Spacer({ minLength: 8 }), VStack({ align: "trailing", spacing: 4 }, lines(ctx)));
const recent = ctx => { const n = streak(d => ctx.state.days[d] > 0 || undefined, todayOf(ctx));
  return box({ maxWidth: "infinity", height: 72, margin: { horizontal: -4, bottom: -4 }, cornerRadius: "concentric" }, second("Racha", 15),
    t(n + (n === 1 ? " día seguido" : " días seguidos"), 20, "bold", { contentTransition: "numericText" })); };

widget = {
  layout: 2,
  initialState: { angle: 0, days: {}, total: 0, bestDay: null },   // bestDay: most spins in 1 day
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    spin(ctx) { const s = ctx.state, today = todayOf(ctx), roll = dice((ctx.now + s.total * 7919) % 2147483646 + 1);
      roll(); roll(); const turns = Math.round((6 + roll() * 3.9) * 10) / 10;   // 6.0 to 9.9 turns in the 2 s spin: faster would strobe on a 3-lobe shape, a new strength at each tap
      s.angle = Math.round(s.angle + turns * 360);   // always forward, so the animation spins one way
      s.days[today] = (s.days[today] || 0) + 1;
      for (const k of Object.keys(s.days)) if (+k < today - 400) delete s.days[k];
      s.total += 1; s.bestDay = Math.max(bestDay(ctx), s.days[today]); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) { const f = ctx.family, W = ctx.width, H = ctx.height, s = ctx.state, n = s.days[todayOf(ctx)] || 0, root = { ...base, design: "rounded" };
    if (f === "small") { const D = H - 40 - 26;
      return VStack({ ...root, spacing: 8 }, HStack({ height: 18, maxWidth: "infinity" }, second("Hoy", 15), Spacer({ minLength: 4 }), t(n + giros(n), 15, "semibold", { contentTransition: "numericText" })), spinner(ctx, D)); }
    if (f === "medium") { const D = H - 40;
      return HStack({ ...root, spacing: 16 }, spinner(ctx, D),
        VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "leading" },
          second("Giros hoy", 15), t(n, 34, "bold", { contentTransition: "numericText", accentable: true }), Spacer({ minLength: 4 }),
          week(ctx, 28, false), Spacer({ minLength: 4 }),
          t("Mejor día " + bestDay(ctx) + giros(bestDay(ctx)), 13, "regular", { color: P("#14203DB8", "#EEF2FF9E") }))); }
    if (f === "extraWide") { const cw = (W - 40 - 32) / 2, D = Math.min(cw, H - 40);
      return HStack({ ...root, spacing: 32 },
        VStack({ width: cw, maxHeight: "infinity" }, spinner(ctx, D)),
        VStack({ spacing: 8, width: cw, maxHeight: "infinity" }, stats(ctx), week(ctx, H - 40 - 61 - 8 - 20 - 8 - 72, true), recent(ctx))); }
    if (f === "large") { const D = Math.min(180, W - 40 - 116);
      return VStack({ ...root, spacing: 16 },
        HStack({ spacing: 16, height: D, maxWidth: "infinity" }, spinner(ctx, D), VStack({ align: "leading", spacing: 8, ...FULL, frameAlign: "leading" }, hero(ctx), Spacer({ minLength: 0 }), stacked(ctx))),
        week(ctx, H - 40 - D - 16 - 20, true)); }
    const D = Math.min(W - 40, H - 40 - 61 - 64 - 72 - 48);
    return VStack({ ...root, spacing: 16 }, spinner(ctx, D), stats(ctx), VStack({ spacing: 0, height: 64, maxWidth: "infinity" }, week(ctx, 44, true)), recent(ctx));
  },
};
