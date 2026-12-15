/* eslint-disable */
/* Flat SVG artwork of the PPSC v2.1 board. Copied from the SHSI-PORTFOLIO hero board (src/components/Hero/PCBArtwork.jsx). */
import { memo } from 'react';
import styles from './PCBArtwork.module.css';

/* The board's flat artwork: everything a fab house would print or etch, plus
   the parts too short to deserve real 3D. One static SVG on a 400-unit grid
   (the board is ~60 mm square, so 1 mm ≈ 6.7 units). PCBScene.jsx positions
   the tall parts over it in percentages of the same grid (x / 4 = %).

   How it reads as a real board: copper under solder mask is only a lighter
   green, never gold. Traces are visible because the ground pour keeps a
   clearance gap around them, and metal shows only where the mask is opened
   (pads). So every trace is drawn twice, a wide "gap" stroke in bare-mask
   green and the copper on top of it. */

// A point `z` above the board draws this far from its footprint at the board's
// rest pose (rotateX 58°, rotateZ −22°). Low parts fake their side walls with it.
const RISE_X = 0.6;
const RISE_Y = -1.48;

// ── Footprint geometry shared by pads and traces ─────────────────────────
const ESP_ROW = Array.from({ length: 14 }, (_, i) => 154 + i * 8.6);   // castellations, long edges
const ESP_COL = Array.from({ length: 10 }, (_, i) => 151 + i * 10.4);  // short edge opposite the antenna
const J1 = Array.from({ length: 6 }, (_, i) => 168 + i * 16);          // UART/program header, y = 22
const J2 = Array.from({ length: 7 }, (_, i) => 160 + i * 16);          // GPIO header, x = 378
const DHT_PINS = [58, 74, 90, 106];                                    // x = 142
const J1_NAMES = ['3V3', 'GND', 'TX', 'RX', 'IO0', 'EN'];
const J2_NAMES = ['IO32', 'IO33', 'IO25', 'IO26', 'IO27', 'IO14', 'IO13'];

const r1 = (n) => Math.round(n * 10) / 10;

const TRACES = [
  // 3V3 rail from the header down to the module, and the DHT's supply off it
  { w: 'pwr', d: 'M168 27 V108 L162.6 113.4 V131' },
  { w: 'pwr', d: 'M142 58 H168' },
  // DHT22 data (pulled up by R1)
  { d: 'M142 74 H150 L154 78 V131' },
  // UART / strapping pins fan out to J1
  ...[0, 1, 2, 3].map((k) => {
    const x = ESP_ROW[3 + k]; const j = J1[2 + k]; const ys = 98 + 3 * k;
    return { d: `M${r1(x)} 131 V${ys} L${j} ${r1(ys - (j - x))} V27` };
  }),
  // MQ-135 analog out through the R2/R3 divider
  { d: 'M292 106 H256.5' },
  { d: 'M243.5 106 L240 109.5 V131' },
  { d: 'M243.5 94 L240 97.5 V109.5' },
  // MQ-135 heater supply
  { w: 'pwr', d: 'M284 68 H270 L262 60 V46' },
  // GPIO fan-out to J2
  ...J2.map((yj, k) => {
    const ye = ESP_COL[k + 1]; const xs = 318 - 2 * k; const dy = yj - ye;
    return { d: `M281 ${r1(ye)} H${xs} L${r1(xs + Math.abs(dy))} ${yj} H372` };
  }),
  // BOOT button (IO0) and the RGB LED's data line
  { d: 'M154 265 V268 L147 275 H92 L84 267 V230 L76 222 H58' },
  { d: 'M162.6 265 V271 L152.6 281 H97 L86 292 H76' },
  // I²C to the OLED header
  { d: 'M257.2 265 V267 L261.2 271 H321 L325 275 V286' },
  { d: 'M248.6 265 V272 L252.6 276 H305 L309 280 V286' },
  // EN button, LED supply, USB power in, regulator out
  { d: 'M58 170 H74' },
  { d: 'M44 304 H35' },
  { w: 'pwr', d: 'M96 388 H116' },
  { w: 'pwr', d: 'M152 377 H171.5' },
  { w: 'pwr', d: 'M160 377 V368' },
];

const VIAS = [
  [262, 42], [74, 170], [35, 304], [160, 365], [84, 246], [300, 268], [340, 262],
  [226, 60], [186, 46], [130, 132], [130, 262], [118, 276], [214, 300], [222, 356],
  // stitching along the edges, tying the top pour to the ground plane below
  ...[40, 62, 84, 106, 128, 150, 262, 284].map((x) => [x, 10]),
  ...[50, 72, 94, 116, 138, 160, 182, 204, 226, 248, 270, 292, 314, 336].map((y) => [10, y]),
  ...[40, 62, 84, 106, 128, 276, 298, 320, 342].map((y) => [391, y]),
  ...[178, 200, 300, 322, 344].map((x) => [x, 395.5]),
];

// A 12×12 data-matrix-style code: solid L finder, clocked opposite edges,
// pseudo-random payload. Deterministic so the artwork never changes.
function matrixCells() {
  const n = 12; const cells = []; let s = 0x2f6e2b1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const on = x === 0 || y === n - 1 ? true
        : y === 0 ? x % 2 === 0
          : x === n - 1 ? y % 2 === 1
            : rnd() > 0.5;
      if (on) cells.push([x, y]);
    }
  }
  return cells;
}
const MATRIX = matrixCells();

/* A short part: its two visible side walls (south and west) and its top face,
   shifted by the rise. Children are drawn in the top face's coordinates. */
function Low({ x, y, w, h, z, top, side, rx = 0.5, children }) {
  const sx = RISE_X * z; const sy = RISE_Y * z;
  const south = `${x},${y + h} ${x + w},${y + h} ${x + w + sx},${y + h + sy} ${x + sx},${y + h + sy}`;
  const west = `${x},${y} ${x},${y + h} ${x + sx},${y + h + sy} ${x + sx},${y + sy}`;
  return (
    <g>
      <polygon className={`${styles[side]} ${styles.wallS}`} points={south} />
      <polygon className={`${styles[side]} ${styles.wallW}`} points={west} />
      <g transform={`translate(${r1(x + sx)} ${r1(y + sy)})`}>
        <rect className={styles[top]} width={w} height={h} rx={rx} />
        {children}
      </g>
    </g>
  );
}

/* Two-terminal chip parts: 'res' is an 0603 resistor (black, marked), 'cap' an
   0805 ceramic capacitor (tan). (cx, cy) is the centre. */
const CHIPS = [
  { cx: 150, cy: 66, vertical: true, code: '103' },
  { cx: 250, cy: 94, code: '203' },
  { cx: 250, cy: 106, code: '103' },
  { cx: 338, cy: 268, vertical: true, code: '472' },
  { cx: 350, cy: 268, vertical: true, code: '472' },
  { cx: 76, cy: 166, kind: 'cap' },
  { cx: 60, cy: 324, kind: 'cap' },
  { cx: 106, cy: 383, vertical: true, kind: 'cap' },
  { cx: 176, cy: 377, kind: 'cap' },
];
function chipGeometry({ cx, cy, vertical = false, kind = 'res' }) {
  const long = kind === 'cap' ? 12.4 : 10.6;
  const short = kind === 'cap' ? 7.4 : 5.4;
  const w = vertical ? short : long; const h = vertical ? long : short;
  const x = cx - w / 2; const y = cy - h / 2;
  const pads = vertical
    ? [[x - 1, y - 1.6, w + 2, 4.6], [x - 1, y + h - 3, w + 2, 4.6]]
    : [[x - 1.6, y - 1, 4.6, h + 2], [x + w - 3, y - 1, 4.6, h + 2]];
  return { x, y, w, h, z: kind === 'cap' ? 5 : 3, pads };
}

function Chip({ chip, pads = true }) {
  const { vertical = false, kind = 'res', code } = chip;
  const { x, y, w, h, z, pads: lands } = chipGeometry(chip);
  const term = 2.6;
  return (
    <g>
      {pads && lands.map(([px, py, pw, ph]) => (
        <g key={`${px}-${py}`}>
          <rect className={styles.open} x={px - 0.7} y={py - 0.7} width={pw + 1.4} height={ph + 1.4} rx="0.8" />
          <rect className={styles.solderFlat} x={px} y={py} width={pw} height={ph} rx="0.6" />
        </g>
      ))}
      <Low x={x} y={y} w={w} h={h} z={z} top={kind === 'cap' ? 'capTop' : 'resTop'} side={kind === 'cap' ? 'capSide' : 'resSide'}>
        {vertical ? (
          <>
            <rect className={styles.term} width={w} height={term} rx="0.4" />
            <rect className={styles.term} y={h - term} width={w} height={term} rx="0.4" />
          </>
        ) : (
          <>
            <rect className={styles.term} width={term} height={h} rx="0.4" />
            <rect className={styles.term} x={w - term} width={term} height={h} rx="0.4" />
          </>
        )}
        {code && (
          <text
            className={styles.resMark}
            x={w / 2} y={h / 2 + 1.25}
            transform={vertical ? `rotate(90 ${w / 2} ${h / 2})` : undefined}
          >{code}</text>
        )}
      </Low>
    </g>
  );
}

/* 6 mm tactile switch: steel can, four legs, a black plunger standing proud. */
const TACTS = [[32, 158], [32, 210]];
const tactPads = ([x, y]) => [5, 19].flatMap((ly) => [[x - 5, y + ly - 2.2], [x + 23, y + ly - 2.2]]);

function Tact({ at, pads = true }) {
  const [x, y] = at;
  return (
    <g>
      {pads && tactPads(at).map(([px, py]) => (
        <g key={`${px}-${py}`}>
          <rect className={styles.open} x={px - 0.8} y={py - 0.8} width="7.6" height="6" rx="0.8" />
          <rect className={styles.solderFlat} x={px} y={py} width="6" height="4.4" rx="0.6" />
        </g>
      ))}
      <Low x={x} y={y} w={24} h={24} z={8} top="steelTop" side="steelSide" rx={1.6}>
        {[[3.2, 3.2], [20.8, 3.2], [3.2, 20.8], [20.8, 20.8]].map(([dx, dy]) => (
          <circle key={`${dx}-${dy}`} className={styles.rivet} cx={dx} cy={dy} r="1.3" />
        ))}
        <circle className={styles.plungerWell} cx="12" cy="12" r="7.6" />
        <line className={styles.plungerSide} x1="12" y1="12" x2={12 + RISE_X * 4} y2={12 + RISE_Y * 4} />
        <circle className={styles.plungerTop} cx={12 + RISE_X * 4} cy={12 + RISE_Y * 4} r="6.2" />
      </Low>
    </g>
  );
}

function ThroughHole({ cx, cy, square = false, soldered = false }) {
  return (
    <g>
      {square
        ? <rect className={styles.open} x={cx - 5.6} y={cy - 5.6} width="11.2" height="11.2" rx="1" />
        : <circle className={styles.open} cx={cx} cy={cy} r="5.6" />}
      {square
        ? <rect fill="url(#pcb-gold)" x={cx - 4.7} y={cy - 4.7} width="9.4" height="9.4" rx="0.6" />
        : <circle fill="url(#pcb-gold)" cx={cx} cy={cy} r="4.7" />}
      {soldered ? (
        <>
          <circle fill="url(#pcb-solder)" cx={cx} cy={cy} r="3.9" />
          <circle className={styles.pinTip} cx={cx + 0.3} cy={cy - 0.5} r="1.1" />
        </>
      ) : (
        <circle className={styles.drill} cx={cx} cy={cy} r="2.3" />
      )}
    </g>
  );
}

/* Everything printed in white ink: outlines, designators, the title block. */
function Silk() {
  return (
    <>
      <g className={styles.silk}>
        {/* part outlines */}
        <rect x="26" y="42" width="100" height="80" rx="1" />
        <circle cx="318" cy="86" r="47" />
        <path d="M102 146 V136 H112 M266 136 H276 V146 M276 250 V260 H266 M112 260 H102 V250" />
        <rect className={styles.silkDash} x="99.5" y="132.5" width="49" height="131" rx="1" />
        <rect x="234" y="282" width="134" height="88" rx="1" />
        <rect x="160" y="14" width="96" height="16" rx="1" />
        <rect x="370" y="152" width="16" height="112" rx="1" />
        <rect x="47" y="285" width="26" height="26" rx="1" />
        <path d="M47 289 L51 285" />
        <rect x="30" y="156" width="28" height="28" rx="1" />
        <rect x="30" y="208" width="28" height="28" rx="1" />
        <rect x="124" y="358" width="22" height="38" rx="1" />
        <path d="M38 360 V398 M98 360 V398 M38 360 H98" />
        {/* pin-1 and polarity marks */}
        <circle className={styles.silkFill} cx="156" cy="22" r="1.5" />
        <circle className={styles.silkFill} cx="378" cy="148" r="1.5" />
        <circle className={styles.silkFill} cx="150" cy="268.5" r="1.4" />
        <circle className={styles.silkFill} cx="148" cy="52" r="1.2" />
      </g>
      <g className={styles.silkText}>
        {J1.map((x, i) => <text key={x} x={x} y="38.5" textAnchor="middle" className={styles.t4}>{J1_NAMES[i]}</text>)}
        {J2.map((y, i) => <text key={y} x="366.5" y={y + 1.6} textAnchor="end" className={styles.t4}>{J2_NAMES[i]}</text>)}
        <text x="206" y="11" textAnchor="middle" className={styles.t4}>J1 · UART</text>
        <text x="378" y="271.5" textAnchor="middle" className={styles.t4}>J2</text>
        <text x="104" y="271" className={styles.t5}>U1</text>
        <text x="124" y="188" textAnchor="middle" className={styles.t4} transform="rotate(-90 124 198)">ANT · KEEP OUT</text>
        <text x="300" y="143" className={styles.t5}>U3 · MQ-135</text>
        <text x="148" y="50" textAnchor="middle" className={styles.t4}>R1</text>
        <text x="236" y="91" textAnchor="end" className={styles.t4}>R2</text>
        <text x="236" y="103.5" textAnchor="end" className={styles.t4}>R3</text>
        <text x="148" y="114" className={styles.t4} transform="rotate(-90 148 114)">U2 · DHT22</text>
        <text x="44" y="192" textAnchor="middle" className={styles.t5}>EN</text>
        <text x="44" y="244" textAnchor="middle" className={styles.t5}>BOOT</text>
        <text x="76" y="158" textAnchor="middle" className={styles.t4}>C4</text>
        <text x="60" y="319" textAnchor="middle" className={styles.t4}>D1 · WS2812</text>
        <text x="60" y="332" textAnchor="middle" className={styles.t4}>C5</text>
        <text x="68" y="357" textAnchor="middle" className={styles.t5}>J3 · USB-C</text>
        <text x="135" y="354.5" textAnchor="middle" className={styles.t4}>U4 · 3V3</text>
        <text x="106" y="372" textAnchor="middle" className={styles.t4}>C1</text>
        <text x="176" y="369" textAnchor="middle" className={styles.t4}>C2</text>
        <text x="344" y="278" textAnchor="middle" className={styles.t4}>R4 R5</text>
        {/* title block */}
        <text x="214" y="382" className={styles.t9}>PPSC v2.1</text>
        <text x="214" y="390.5" className={styles.t4}>FRESHNESS NODE · REV A · 2026</text>
      </g>
      {/* data-matrix serial and the QC sticker */}
      <rect className={styles.silkFill} x="189" y="371.5" width="20" height="20" />
      {MATRIX.map(([mx, my]) => (
        <rect key={`${mx}-${my}`} className={styles.matrixCell} x={190 + mx * 1.5} y={372.5 + my * 1.5} width="1.52" height="1.52" />
      ))}
      <rect className={styles.sticker} x="312" y="375" width="52" height="15" rx="1.2" />
      <text x="338" y="381.2" textAnchor="middle" className={styles.stickerText}>S/N 2026-0427</text>
      <text x="338" y="387.4" textAnchor="middle" className={styles.stickerText}>QC PASS · SHSI</text>
    </>
  );
}

/* The parts too short for real 3D, with their walls faked in-plane. `pads`
   is false in the exploded view, where the lands belong to the copper sheet. */
function ShortParts({ pads = true }) {
  return (
    <>
      {CHIPS.map((c) => <Chip key={`${c.cx}-${c.cy}`} chip={c} pads={pads} />)}
      {TACTS.map((at) => <Tact key={at[1]} at={at} pads={pads} />)}
      {/* SOT-223 regulator: three gull-wing leads one side, the heat tab the other */}
      {[366, 377, 388].map((y) => <rect key={y} className={styles.lead} x="117" y={y - 1.8} width="11" height="3.6" rx="0.6" />)}
      <rect className={styles.lead} x="143" y="368" width="9" height="18" rx="0.8" />
      <Low x={126} y={360} w={18} h={34} z={8} top="icTop" side="icSide" rx={1}>
        <circle className={styles.icDot} cx="3.2" cy="30.6" r="1.1" />
        <text className={styles.icMark} x="9" y="18" transform="rotate(-90 9 17)" textAnchor="middle">AMS1117</text>
        <text className={styles.icMark} x="14.5" y="18" transform="rotate(-90 14.5 17)" textAnchor="middle">3.3 2645</text>
      </Low>
    </>
  );
}

/* ── Pad geometry as data, for the exploded view's copper and mask sheets ── */
const HOLES = [[16, 16], [384, 16], [16, 384], [384, 384]];
const FIDUCIALS = [[24, 132], [384, 282], [106, 20]];
const SMD_LANDS = [
  ...ESP_ROW.flatMap((x) => [[x - 2.6, 129.5, 5.2, 11], [x - 2.6, 255.5, 5.2, 11]]),
  ...ESP_COL.map((y) => [270, y - 2.6, 11.5, 5.2]),
  ...[[43, 289.4], [70.4, 289.4], [43, 301.4], [70.4, 301.4]].map(([x, y]) => [x, y, 6.6, 5.2]),
  ...[366, 377, 388].map((y) => [113, y - 3, 12, 6]),
  [144, 365, 12, 24],
  ...CHIPS.flatMap((c) => chipGeometry(c).pads),
  ...TACTS.flatMap(tactPads).map(([x, y]) => [x, y, 6, 4.4]),
];
const THRU = [
  ...J1.map((x, i) => ({ cx: x, cy: 22, square: i === 0 })),
  ...J2.map((y, i) => ({ cx: 378, cy: y, square: i === 0 })),
  ...DHT_PINS.map((y) => ({ cx: 142, cy: y })),
];
const grow = ([x, y, w, h], by) => ({ x: x - by, y: y - by, width: w + 2 * by, height: h + 2 * by });

function Defs() {
  return (
    <defs>
      <linearGradient id="pcb-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f6e2a0" />
        <stop offset="0.5" stopColor="#d9b55a" />
        <stop offset="1" stopColor="#a27c2c" />
      </linearGradient>
      <radialGradient id="pcb-solder" cx="0.36" cy="0.3" r="0.85">
        <stop offset="0" stopColor="#fbfcfd" />
        <stop offset="0.45" stopColor="#bfc4c9" />
        <stop offset="1" stopColor="#6c7178" />
      </radialGradient>
      <linearGradient id="pcb-steel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e9eaec" />
        <stop offset="0.45" stopColor="#b9bcc1" />
        <stop offset="0.55" stopColor="#d5d7da" />
        <stop offset="1" stopColor="#8b8f95" />
      </linearGradient>
      <radialGradient id="pcb-glow" cx="0.3" cy="0.22" r="0.9">
        <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
        <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.28" />
      </radialGradient>
      {/* glass-fibre weave showing faintly through the mask */}
      <pattern id="pcb-weave" width="2.6" height="2.6" patternUnits="userSpaceOnUse">
        <path d="M0 0.3H2.6M0.3 0V2.6" stroke="#000" strokeOpacity="0.1" strokeWidth="0.45" />
      </pattern>
      <filter id="pcb-soft" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="2.6" />
      </filter>
      <clipPath id="pcb-outline"><rect width="400" height="400" rx="5" /></clipPath>
      <linearGradient id="pcb-copper" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f0a868" />
        <stop offset="0.42" stopColor="#c8733a" />
        <stop offset="0.56" stopColor="#e39a5c" />
        <stop offset="1" stopColor="#9a4f24" />
      </linearGradient>
    </defs>
  );
}

/* ── The exploded view: one sheet per fabrication layer (PCBScene stacks them) ── */

// The bare laminate: glass-epoxy, drilled.
function CoreLayer() {
  return (
    <g clipPath="url(#pcb-outline)">
      <rect className={styles.coreSheet} width="400" height="400" />
      <rect width="400" height="400" fill="url(#pcb-weave)" />
      <rect width="400" height="400" fill="url(#pcb-weave)" transform="rotate(90 200 200)" />
      {THRU.map(({ cx, cy }) => <circle key={`${cx}-${cy}`} className={styles.drillThrough} cx={cx} cy={cy} r="2.3" />)}
      {VIAS.map(([cx, cy]) => <circle key={`${cx}-${cy}`} className={styles.drillThrough} cx={cx} cy={cy} r="0.8" />)}
      {HOLES.map(([cx, cy]) => <circle key={`${cx}-${cy}`} className={styles.drillThrough} cx={cx} cy={cy} r="5.6" />)}
      <rect width="400" height="400" fill="url(#pcb-glow)" />
    </g>
  );
}

// Top copper as etched: the pour with its clearances, traces, lands, annular
// rings. White in the mask is copper, black is etched away.
function CopperLayer() {
  const stroke = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <>
      <defs>
        <mask id="pcb-cu-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="400">
          <rect x="5" y="5" width="390" height="390" rx="3" fill="#fff" />
          <rect x="98" y="131" width="52" height="134" rx="1.5" fill="#000" />
          {HOLES.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="13" fill="#000" />)}
          {TRACES.map((t) => <path key={t.d} d={t.d} {...stroke} stroke="#000" strokeWidth={t.w === 'pwr' ? 6.6 : 5.2} />)}
          {TRACES.map((t) => <path key={t.d} d={t.d} {...stroke} stroke="#fff" strokeWidth={t.w === 'pwr' ? 3 : 1.7} />)}
          {VIAS.map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="2.9" fill="#000" /><circle cx={cx} cy={cy} r="2" fill="#fff" /><circle cx={cx} cy={cy} r="0.8" fill="#000" />
            </g>
          ))}
          {SMD_LANDS.map((l) => <rect key={`g${l[0]}-${l[1]}`} {...grow(l, 1)} rx="0.9" fill="#000" />)}
          {SMD_LANDS.map((l) => <rect key={`c${l[0]}-${l[1]}`} {...grow(l, 0)} rx="0.6" fill="#fff" />)}
          {THRU.map(({ cx, cy, square }) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="6" fill="#000" />
              {square
                ? <rect x={cx - 4.7} y={cy - 4.7} width="9.4" height="9.4" rx="0.6" fill="#fff" />
                : <circle cx={cx} cy={cy} r="4.7" fill="#fff" />}
              <circle cx={cx} cy={cy} r="2.3" fill="#000" />
            </g>
          ))}
          {HOLES.map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}><circle cx={cx} cy={cy} r="8.6" fill="#fff" /><circle cx={cx} cy={cy} r="5.6" fill="#000" /></g>
          ))}
          {FIDUCIALS.map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}><circle cx={cx} cy={cy} r="5" fill="#000" /><circle cx={cx} cy={cy} r="2" fill="#fff" /></g>
          ))}
        </mask>
      </defs>
      <rect width="400" height="400" fill="url(#pcb-copper)" mask="url(#pcb-cu-mask)" />
    </>
  );
}

// Solder mask: a translucent green sheet, open wherever something gets soldered.
function MaskLayer() {
  return (
    <>
      <defs>
        <mask id="pcb-sm-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="400">
          <rect width="400" height="400" rx="5" fill="#fff" />
          {SMD_LANDS.map((l) => <rect key={`${l[0]}-${l[1]}`} {...grow(l, 0.7)} rx="0.9" fill="#000" />)}
          {THRU.map(({ cx, cy }) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5.6" fill="#000" />)}
          {HOLES.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="9.6" fill="#000" />)}
          {FIDUCIALS.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5" fill="#000" />)}
        </mask>
      </defs>
      <g mask="url(#pcb-sm-mask)">
        <rect className={styles.maskSheet} width="400" height="400" />
        <rect width="400" height="400" fill="url(#pcb-glow)" />
      </g>
    </>
  );
}

function PartsLayer() {
  return (
    <>
      {DHT_PINS.map((y) => <rect key={y} className={styles.lead} x="122" y={y - 0.9} width="19" height="1.8" rx="0.9" />)}
      <ShortParts pads={false} />
    </>
  );
}

const LAYERS = { core: CoreLayer, copper: CopperLayer, mask: MaskLayer, silk: Silk, parts: PartsLayer };

/* `layer` picks one sheet of the exploded view; without it, the assembled board. */
function PCBArtwork({ layer }) {
  const Layer = layer ? LAYERS[layer] : null;
  if (Layer) {
    return (
      <svg className={styles.art} viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">
        <Defs />
        <Layer />
      </svg>
    );
  }
  return (
    <svg className={styles.art} viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">
      <Defs />

      <g clipPath="url(#pcb-outline)">
        {/* ── mask over bare laminate, then the ground pour ── */}
        <rect className={styles.bare} width="400" height="400" />
        <rect className={styles.pour} x="5" y="5" width="390" height="390" rx="3" />
        {/* no copper under the antenna, or around the mounting holes */}
        <rect className={styles.bare} x="98" y="131" width="52" height="134" rx="1.5" />
        {[[16, 16], [384, 16], [16, 384], [384, 384]].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} className={styles.bare} cx={cx} cy={cy} r="13" />
        ))}

        {/* ── clearance gaps, then the copper ── */}
        <g className={styles.gap}>
          {TRACES.map((t) => <path key={t.d} d={t.d} className={t.w === 'pwr' ? styles.gapPwr : undefined} />)}
        </g>
        <g className={styles.copper}>
          {TRACES.map((t) => <path key={t.d} d={t.d} className={t.w === 'pwr' ? styles.cuPwr : undefined} />)}
        </g>

        {/* tented vias: a mask-covered ring with the drill dimple in it */}
        {VIAS.map(([cx, cy]) => (
          <g key={`${cx}-${cy}`}>
            <circle className={styles.bare} cx={cx} cy={cy} r="2.9" />
            <circle className={styles.viaRing} cx={cx} cy={cy} r="2" />
            <circle className={styles.viaDrill} cx={cx} cy={cy} r="0.8" />
          </g>
        ))}

        <rect width="400" height="400" fill="url(#pcb-weave)" />

        {/* ── exposed metal ── */}
        {/* ESP32 module lands: gold, with the reflowed solder climbing the castellations */}
        {ESP_ROW.flatMap((x) => [[x - 2.6, 129.5, 5.2, 11], [x - 2.6, 255.5, 5.2, 11]]).concat(
          ESP_COL.map((y) => [270, y - 2.6, 11.5, 5.2])
        ).map(([x, y, w, h]) => (
          <g key={`${x}-${y}`}>
            <rect className={styles.open} x={x - 0.7} y={y - 0.7} width={w + 1.4} height={h + 1.4} rx="0.9" />
            <rect fill="url(#pcb-gold)" x={x} y={y} width={w} height={h} rx="0.7" />
          </g>
        ))}
        {ESP_ROW.map((x) => <ellipse key={x} fill="url(#pcb-solder)" cx={x} cy="260.6" rx="2.3" ry="2.9" />)}
        {ESP_COL.map((y) => <ellipse key={y} fill="url(#pcb-solder)" cx="276.4" cy={y} rx="2.9" ry="2.3" />)}

        {/* headers: J1 unpopulated along the top, J2 along the right edge */}
        {J1.map((x, i) => <ThroughHole key={x} cx={x} cy={22} square={i === 0} />)}
        {J2.map((y, i) => <ThroughHole key={y} cx={378} cy={y} square={i === 0} />)}

        {/* DHT22: four formed leads soldered into their holes */}
        {DHT_PINS.map((y) => (
          <g key={y}>
            <ThroughHole cx={142} cy={y} soldered />
            <rect className={styles.lead} x="122" y={y - 0.9} width="19" height="1.8" rx="0.9" />
          </g>
        ))}

        {/* RGB LED lands, regulator lands, USB shell tabs */}
        {[[43, 289.4], [70.4, 289.4], [43, 301.4], [70.4, 301.4]].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect className={styles.open} x={x - 0.7} y={y - 0.7} width="8" height="6.6" rx="0.8" />
            <rect className={styles.solderFlat} x={x} y={y} width="6.6" height="5.2" rx="0.6" />
          </g>
        ))}
        {[366, 377, 388].map((y) => (
          <g key={y}>
            <rect className={styles.open} x="112.3" y={y - 3.7} width="13.4" height="7.4" rx="0.8" />
            <rect className={styles.solderFlat} x="113" y={y - 3} width="12" height="6" rx="0.6" />
          </g>
        ))}
        <rect className={styles.open} x="143.3" y="364.3" width="13.4" height="25.4" rx="0.8" />
        <rect className={styles.solderFlat} x="144" y="365" width="12" height="24" rx="0.6" />

        {/* mounting holes: plated ring, drilled clean through */}
        {[[16, 16], [384, 16], [16, 384], [384, 384]].map(([cx, cy]) => (
          <g key={`${cx}-${cy}`}>
            <circle className={styles.open} cx={cx} cy={cy} r="9.6" />
            <circle fill="url(#pcb-gold)" cx={cx} cy={cy} r="8.6" />
            <circle className={styles.drillThrough} cx={cx} cy={cy} r="5.6" />
            <circle className={styles.drillLip} cx={cx} cy={cy} r="5.6" />
          </g>
        ))}

        {/* fiducials for the pick-and-place camera */}
        {[[24, 132], [384, 282], [106, 20]].map(([cx, cy]) => (
          <g key={`${cx}-${cy}`}>
            <circle className={styles.open} cx={cx} cy={cy} r="5" />
            <circle fill="url(#pcb-gold)" cx={cx} cy={cy} r="2" />
          </g>
        ))}

        <Silk />

        {/* ── shadows the tall parts throw across the board (light from the north-west) ── */}
        <g className={styles.cast} filter="url(#pcb-soft)">
          <rect x="34" y="50" width="104" height="84" rx="2" />
          <rect x="108" y="142" width="172" height="122" rx="2" />
          <rect x="156" y="148" width="126" height="118" rx="2" />
          <ellipse cx="330" cy="100" rx="48" ry="46" />
          <rect x="242" y="290" width="132" height="86" rx="2" />
          <rect x="46" y="366" width="62" height="34" rx="2" />
          <rect x="52" y="292" width="24" height="22" rx="2" />
        </g>

        <ShortParts />

        {/* overall lighting: a soft hot-spot toward the light, falling off to the far corner */}
        <rect width="400" height="400" fill="url(#pcb-glow)" style={{ mixBlendMode: 'soft-light' }} />
      </g>
    </svg>
  );
}

export default memo(PCBArtwork);
