import React, { memo, useId } from "react";

// Fixed seeds keep every silhouette in place while the workspace re-renders.
function ink(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function pine(seed) {
  const random = ink(seed);
  let d = "M-1.6 0 L0 -100 L1.5 0Z";
  for (const side of [-1, 1]) {
    for (let i = 0; i < 27; i++) {
      const y = i * 3.05 + random() * 3;
      const span = side * (2 + y * 0.23) * (0.42 + random() * 0.64);
      d += `M0 ${y - 100}`;
      for (let j = 1; j <= 12; j++) {
        const x = j / 12;
        const tip = y - 100 + x * (3 + y * 0.13) + random() * 4;
        d += `L${(span * x).toFixed(1)} ${tip.toFixed(1)}`;
      }
      d += `L0 ${y - 91}Z`;
    }
  }
  return d;
}
const pines = [pine(9), pine(48), pine(111)];

function forest(x, end, baseline, height) {
  const random = ink(x + 8);
  let d = "";
  for (; x < end; x += 1 + random() * 2) {
    const y = baseline(x);
    const h =
      height * (0.18 + random() * 0.82) * (0.84 + Math.sin(x / 8) * 0.2);
    d += `M${x - h * 0.24} ${y + 4}l${h * 0.25} -${h + 4}l${h * 0.25} ${h + 4}z`;
  }
  return d;
}

const farWoods = forest(173, 560, (x) => 171 - Math.max(0, x - 340) * 0.24, 10);
const nearWoods = forest(350, 564, (x) => 221 - (x - 350) * 0.33, 18);
const westWoods = forest(89, 253, (x) => 144 + (x - 89) * 0.225, 13);
const westShore = [
  [88, 185, 58],
  [102, 186, 33],
  [115, 191, 50],
  [123, 192, 30],
  [138, 198, 45],
  [154, 200, 28],
  [162, 206, 22],
  [177, 211, 30],
  [184, 217, 19],
  [197, 219, 17],
  [208, 226, 11],
];
const shore = [
  [363, 220, 12],
  [379, 216, 22],
  [388, 216, 17],
  [398, 211, 28],
  [410, 210, 21],
  [420, 214, 40],
  [430, 211, 32],
  [437, 206, 51],
  [448, 204, 36],
  [456, 201, 27],
  [468, 198, 62],
  [474, 198, 48],
  [492, 197, 80],
  [506, 190, 53],
  [515, 191, 45],
  [524, 188, 102],
  [535, 185, 74],
  [546, 181, 49],
  [555, 181, 87],
];
const summit =
  "M135 175 L193 146 L214 143 L233 128 L251 124 L278 133 L296 130 L327 144 L362 129 L377 128 L407 105 L419 103 L450 77 L463 74 L486 90 L495 89 L528 102 L560 86";
const headland =
  "M56 184 C118 180 164 117 204 114 S276 143 304 149 S341 165 384 174";
const foothills =
  "M269 191 C332 188 359 166 399 160 S472 125 500 126 Q532 124 560 110";
const closeHill = "M0 181 Q103 169 163 203 T275 245";
const foreground = "M369 245 Q421 221 482 208 T575 178";

function Grove({ trees, id }) {
  return trees.map(([x, y, h], i) => (
    <use
      key={x}
      href={"#" + id + "pine" + (i % 3)}
      transform={`translate(${x} ${y}) scale(${h / 100})`}
    />
  ));
}

function Etching({ d, color, spacing, count }) {
  return (
    <g stroke={color} fill="none" strokeWidth=".65" opacity=".36">
      {Array.from({ length: count }, (_, i) => (
        <path
          key={i}
          d={d}
          transform={`translate(${-i * 0.45} ${spacing * (i + 1)})`}
        />
      ))}
    </g>
  );
}

export default memo(function Landscape() {
  const id = useId();
  const paint = (name) => `url(#${id}${name})`;
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 560 245"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <style>{`
          @keyframes veridex-flight { to { transform: translate(13px,-4px); } }
          @media (prefers-reduced-motion:no-preference) {
            .veridex-flock { animation: veridex-flight 11s ease-in-out infinite alternate; }
          }
        `}</style>
        <linearGradient id={id + "sun"} x2="0" y2="1">
          <stop stopColor="#f5af64" />
          <stop offset="1" stopColor="#f6d89c" />
        </linearGradient>
        <linearGradient id={id + "water"} x2="0" y2="1">
          <stop stopColor="#f6f2de" />
          <stop offset="1" stopColor="#c4d5c5" />
        </linearGradient>
        <linearGradient id={id + "mist"} x2="0" y2="1">
          <stop stopColor="#9cb8a9" />
          <stop offset="1" stopColor="#e3e5cf" />
        </linearGradient>
        <filter id={id + "grain"} x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".87"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <path
          id={id + "bird"}
          d="M-7 -2 Q-3 -2 0 1.8 Q2 -2 7 -3 Q3 -1 0 4 Q-3 -.5 -7 -2"
        />
        {pines.map((d, i) => (
          <path key={i} id={id + "pine" + i} d={d} />
        ))}
      </defs>
      <circle cx="341" cy="81" r="47" fill={paint("sun")} />
      <path
        fill="#eeeada"
        d="M96 79 Q153 78 180 74 Q185 66 205 69 Q239 49 253 70 Q282 69 289 77 L337 79Z M391 57 Q412 56 422 53 Q435 44 447 51 Q459 38 477 49 Q494 46 504 54 L542 57Z"
      />
      <path
        fill="#faf9f5"
        opacity=".89"
        d="M223 83 H355 Q319 78 283 80Z M319 99 H472 L402 96 L381 93 L364 96Z M233 91 H315 L265 89Z"
      />
      <g className="veridex-flock" fill="#39554a">
        <use
          href={"#" + id + "bird"}
          transform="translate(270 43) rotate(-10) scale(.92)"
        />
        <use
          href={"#" + id + "bird"}
          transform="translate(250 54) rotate(8) scale(.68)"
        />
        <use
          href={"#" + id + "bird"}
          transform="translate(291 55) rotate(13) scale(.55)"
        />
        <use
          href={"#" + id + "bird"}
          transform="translate(282 65) rotate(-8) scale(.4)"
        />
      </g>
      <path
        fill="#dce0cd"
        d="M0 162 L136 116 L168 119 L209 100 L219 101 L256 91 L287 110 L297 107 L327 122 L353 109 L362 110 L385 91 L401 89 L426 68 L449 83 L473 79 L515 61 L530 58 L560 37 V190 H0Z"
      />
      <path d={summit + "V183 H135Z"} fill={paint("mist")} />
      <Etching d={summit} color="#f9f6de" spacing={2.2} count={13} />
      <path
        fill="#668e7c"
        opacity=".52"
        d="M463 74 L475 99 L487 107 L495 121 L505 111 L560 86 V144 L371 158 L435 133 L459 116 L470 113 L454 106Z"
      />
      <path d={farWoods} fill="#84a18b" />
      <path d="M173 171 H340 L560 118 V193 H173Z" fill="#84a18b" />
      <path d={headland + "H56Z"} fill="#799e88" />
      <Etching d={headland} color="#436f62" spacing={2.5} count={24} />
      <path d="M0 178 H560 V245 H0Z" fill={paint("water")} />
      <path d={foothills + "V191Z"} fill="#588473" />
      <Etching d={foothills} color="#c2d1a8" spacing={2} count={26} />
      <g fill="#436f60">
        <path d={westWoods} />
        <path d="M0 167 Q49 146 89 144 L254 181 L292 194 H0Z" />
      </g>
      <path
        stroke="#799c8c"
        strokeWidth=".8"
        opacity=".7"
        d="M170 198H267 M206 204H281 M278 191H325 M353 195H438 M327 203H366 M361 209H434 M264 212H318 M214 227H342 M304 216H330 M278 239H368 M192 233H245"
      />
      <path
        stroke="#fff3cb"
        strokeWidth="2"
        d="M323 193H352 M333 198H358 M314 202H348 M327 208H357 M312 213H351 M329 219H370 M314 224H345 M321 230H368 M296 237H349"
      />
      <path d={nearWoods} fill="#416854" />
      <path d="M350 220 L560 150 V245 H350Z" fill="#416854" />
      <g fill="#1f5045">
        <Grove trees={shore} id={id} />
        <path d="M273 245 Q303 230 356 218 Q405 209 448 199 Q528 185 560 167 V245Z" />
      </g>
      <path fill="#103f38" d={foreground + "V245Z"} />
      <Etching d={foreground} color="#477160" spacing={2.6} count={23} />
      <g fill="#2e6152">
        <Grove trees={westShore} id={id} />
        <path d={closeHill + "H0Z"} />
      </g>
      <Etching d={closeHill} color="#163f39" spacing={2.1} count={32} />
      <rect
        width="560"
        height="245"
        filter={paint("grain")}
        opacity=".13"
        style={{ mixBlendMode: "multiply" }}
      />
    </svg>
  );
});
