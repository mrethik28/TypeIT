import type { Mood } from "./lines";

interface Props {
  mood: Mood;
  talking: boolean;
  typing: boolean;
}

/** Mildred: an original grumpy grandmother at her typewriter. Pure SVG + CSS animation. */
export function Granny({ mood, talking, typing }: Props) {
  const cls = ["granny", `mood-${mood}`, talking && "is-talking", typing && "is-typing"].filter(Boolean).join(" ");
  return (
    <svg className={cls} viewBox="0 0 200 220" role="img" aria-label="Mildred, a grumpy old lady at a typewriter">
      {/* body: mauve cardigan */}
      <g className="g-body">
        <path d="M34 222 Q38 150 100 140 Q162 150 166 222 Z" fill="#8c5f7e" />
        <path d="M100 142 L100 222" stroke="#704a65" strokeWidth="2" />
        <circle cx="100" cy="182" r="3" fill="#e9dcc2" />
        <circle cx="100" cy="200" r="3" fill="#e9dcc2" />
        <path d="M84 143 L100 166 L116 143 Z" fill="#f4efe6" />
        {/* pearls */}
        {[84, 88, 93, 100, 107, 112, 116].map((x, i) => (
          <circle key={x} cx={x} cy={146 + [0, 4, 7, 8, 7, 4, 0][i]} r="2.6" fill="#fbf7ee" stroke="#d6cdbb" strokeWidth=".6" />
        ))}
      </g>

      <g className="g-head">
        {/* hair back + bun */}
        <ellipse cx="100" cy="84" rx="42" ry="38" fill="#c8c7cf" />
        <circle cx="100" cy="42" r="17" fill="#d4d3da" />
        <path d="M88 40 Q100 30 112 40" stroke="#b3b2bb" strokeWidth="2" fill="none" />
        <rect x="92" y="118" width="16" height="24" fill="#efc4a2" />
        {/* ears + face */}
        <ellipse cx="65" cy="96" rx="6" ry="9" fill="#e9b893" />
        <ellipse cx="135" cy="96" rx="6" ry="9" fill="#e9b893" />
        <ellipse cx="100" cy="94" rx="34" ry="38" fill="#f3caa8" />
        {/* hair front */}
        <path d="M64 92 Q62 54 100 52 Q138 54 136 92 Q130 68 112 66 Q104 74 100 66 Q92 74 86 66 Q70 68 64 92 Z" fill="#d9d8df" />
        {/* wrinkles */}
        <path d="M84 72 Q100 69 116 72" stroke="#d9a888" strokeWidth="1.2" fill="none" />
        <path d="M82 112 Q80 118 84 123" stroke="#d9a888" strokeWidth="1.4" fill="none" />
        <path d="M118 112 Q120 118 116 123" stroke="#d9a888" strokeWidth="1.4" fill="none" />
        {/* cheeks */}
        <circle cx="78" cy="108" r="6" fill="#ec9f8c" opacity=".35" />
        <circle cx="122" cy="108" r="6" fill="#ec9f8c" opacity=".35" />
        {/* eyebrows */}
        <path className="brow brow-l" d="M74 77 L94 83" stroke="#8d8b95" strokeWidth="4" strokeLinecap="round" />
        <path className="brow brow-r" d="M126 77 L106 83" stroke="#8d8b95" strokeWidth="4" strokeLinecap="round" />
        {/* eyes */}
        <g className="eyes">
          <circle cx="86" cy="94" r="2.8" fill="#2b2b2b" />
          <circle cx="114" cy="94" r="2.8" fill="#2b2b2b" />
        </g>
        {/* glasses */}
        <g stroke="#3c3330" strokeWidth="2.6" fill="rgba(255,255,255,.22)">
          <circle cx="86" cy="94" r="11.5" />
          <circle cx="114" cy="94" r="11.5" />
        </g>
        <path d="M97.5 93 Q100 90 102.5 93" stroke="#3c3330" strokeWidth="2.4" fill="none" />
        <path d="M74.5 92 L66 90 M125.5 92 L134 90" stroke="#3c3330" strokeWidth="2" />
        {/* nose */}
        <path d="M100 98 Q106 108 98 110" stroke="#cf9a78" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* mouth */}
        <path className="mouth mouth-frown" d="M89 120 Q100 113 111 120" stroke="#8a4b43" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <ellipse className="mouth mouth-open" cx="100" cy="119" rx="6" ry="4" fill="#6e2f2a" />
      </g>

      {/* typewriter */}
      <g className="g-typewriter">
        <rect x="60" y="146" width="80" height="30" fill="#fffdf6" stroke="#ddd3bf" />
        <path d="M66 154 H118 M66 160 H128 M66 166 H96" stroke="#9e978a" strokeWidth="1.4" className="paper-lines" />
        <rect x="44" y="172" width="112" height="10" rx="5" fill="#1f2723" />
        <circle cx="42" cy="177" r="6" fill="#3a463f" />
        <circle cx="158" cy="177" r="6" fill="#3a463f" />
        <path d="M36 220 L46 182 H154 L164 220 Z" fill="#2f3b35" />
        {[0, 1, 2].map((row) =>
          Array.from({ length: 9 - row }, (_, i) => (
            <circle key={`${row}-${i}`} cx={62 + row * 5 + i * 10} cy={192 + row * 9} r="3.6" fill="#ede6d3" stroke="#1d2420" strokeWidth="1" />
          )),
        )}
      </g>

      {/* hands */}
      <g className="hand hand-l">
        <path d="M44 222 Q52 196 74 190" stroke="#8c5f7e" strokeWidth="14" strokeLinecap="round" fill="none" />
        <ellipse cx="78" cy="190" rx="9" ry="7" fill="#f3caa8" />
        <path d="M84 188 L90 182" stroke="#f3caa8" strokeWidth="4" strokeLinecap="round" />
      </g>
      <g className="hand hand-r">
        <path d="M156 222 Q148 196 126 190" stroke="#8c5f7e" strokeWidth="14" strokeLinecap="round" fill="none" />
        <ellipse cx="122" cy="190" rx="9" ry="7" fill="#f3caa8" />
        <path d="M116 188 L110 182" stroke="#f3caa8" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
