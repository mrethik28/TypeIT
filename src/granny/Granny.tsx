import type { Mood } from "./lines";

interface Props {
  mood: Mood;
  talking: boolean;
  typing: boolean;
}

/**
 * Granny at her typewriter. Pure SVG; colours and the lights-off extras
 * (glowing eyes, grin, wild hair, cobwebs) are driven by CSS via [data-theme].
 */
export function Granny({ mood, talking, typing }: Props) {
  const cls = ["granny", `mood-${mood}`, talking && "is-talking", typing && "is-typing"].filter(Boolean).join(" ");
  return (
    <svg className={cls} viewBox="0 0 200 220" role="img" aria-label="A grumpy grandmother at a typewriter">
      <defs>
        <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g className="g-body">
        <path className="cardigan" d="M34 222 Q38 150 100 140 Q162 150 166 222 Z" fill="#8c5f7e" />
        <path className="cardigan-seam" d="M100 142 L100 222" stroke="#704a65" strokeWidth="2" />
        <circle className="button-c" cx="100" cy="182" r="3" fill="#e9dcc2" />
        <circle className="button-c" cx="100" cy="200" r="3" fill="#e9dcc2" />
        <path className="blouse" d="M84 143 L100 166 L116 143 Z" fill="#f4efe6" />
        {[84, 88, 93, 100, 107, 112, 116].map((x, i) => (
          <circle key={x} className="pearl" cx={x} cy={146 + [0, 4, 7, 8, 7, 4, 0][i]} r="2.6" fill="#fbf7ee" stroke="#d6cdbb" strokeWidth=".6" />
        ))}
      </g>

      <g className="g-head">
        <ellipse className="hair-back" cx="100" cy="84" rx="42" ry="38" fill="#c8c7cf" />
        {/* lights-off: wild strands */}
        <g className="dark-only hair-wild" stroke="#7d7a86" strokeWidth="2.2" fill="none" strokeLinecap="round">
          <path d="M60 70 Q44 58 40 40" />
          <path d="M58 86 Q38 84 30 70" />
          <path d="M62 104 Q44 112 34 108" />
          <path d="M140 70 Q158 56 158 36" />
          <path d="M142 88 Q162 88 170 74" />
          <path d="M138 104 Q156 114 168 108" />
          <path d="M92 30 Q84 14 90 4" />
          <path d="M110 30 Q120 16 116 6" />
        </g>
        <circle className="hair-bun" cx="100" cy="42" r="17" fill="#d4d3da" />
        <path className="hair-line" d="M88 40 Q100 30 112 40" stroke="#b3b2bb" strokeWidth="2" fill="none" />
        <rect className="skin" x="92" y="118" width="16" height="24" fill="#efc4a2" />
        <ellipse className="skin-shade" cx="65" cy="96" rx="6" ry="9" fill="#e9b893" />
        <ellipse className="skin-shade" cx="135" cy="96" rx="6" ry="9" fill="#e9b893" />
        <ellipse className="skin" cx="100" cy="94" rx="34" ry="38" fill="#f3caa8" />
        <path className="hair-front" d="M64 92 Q62 54 100 52 Q138 54 136 92 Q130 68 112 66 Q104 74 100 66 Q92 74 86 66 Q70 68 64 92 Z" fill="#d9d8df" />
        <g className="wrinkle" stroke="#d9a888" strokeWidth="1.3" fill="none">
          <path d="M84 72 Q100 69 116 72" />
          <path d="M82 112 Q80 118 84 123" />
          <path d="M118 112 Q120 118 116 123" />
        </g>
        <g className="light-only">
          <circle cx="78" cy="108" r="6" fill="#ec9f8c" opacity=".35" />
          <circle cx="122" cy="108" r="6" fill="#ec9f8c" opacity=".35" />
        </g>
        {/* lights-off: hollow eye bags */}
        <g className="dark-only" fill="#3a2a3f" opacity=".55">
          <ellipse cx="86" cy="104" rx="10" ry="4" />
          <ellipse cx="114" cy="104" rx="10" ry="4" />
        </g>
        <path className="brow brow-l" d="M74 77 L94 83" stroke="#8d8b95" strokeWidth="4" strokeLinecap="round" />
        <path className="brow brow-r" d="M126 77 L106 83" stroke="#8d8b95" strokeWidth="4" strokeLinecap="round" />
        <g className="eyes">
          <g className="dark-only eye-glow" filter="url(#glow)">
            <circle cx="86" cy="94" r="5" fill="#ff2a1a" />
            <circle cx="114" cy="94" r="5" fill="#ff2a1a" />
          </g>
          <circle className="pupil" cx="86" cy="94" r="2.8" fill="#2b2b2b" />
          <circle className="pupil" cx="114" cy="94" r="2.8" fill="#2b2b2b" />
        </g>
        <g className="glasses" stroke="#3c3330" strokeWidth="2.6" fill="rgba(255,255,255,.22)">
          <circle cx="86" cy="94" r="11.5" />
          <circle cx="114" cy="94" r="11.5" />
        </g>
        <path className="glasses-bridge" d="M97.5 93 Q100 90 102.5 93 M74.5 92 L66 90 M125.5 92 L134 90" stroke="#3c3330" strokeWidth="2.4" fill="none" />
        <path className="nose" d="M100 98 Q106 108 98 110" stroke="#cf9a78" strokeWidth="2" fill="none" strokeLinecap="round" />
        <g className="light-only">
          <path className="mouth-frown" d="M89 120 Q100 113 111 120" stroke="#8a4b43" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <ellipse className="mouth-open" cx="100" cy="119" rx="6" ry="4" fill="#6e2f2a" />
        </g>
        {/* lights-off: the grin */}
        <g className="dark-only grin">
          <path d="M80 114 Q100 132 120 114 Q100 122 80 114 Z" fill="#1a0f12" stroke="#3a1418" strokeWidth="1.2" />
          <path d="M84 116 L87 121 L90 117.6 L93 122.6 L96 118.6 L100 123.4 L104 118.6 L107 122.6 L110 117.6 L113 121 L116 116 Z" fill="#efe6c8" />
        </g>
      </g>

      <g className="g-typewriter">
        <rect className="paper" x="60" y="146" width="80" height="30" fill="#fffdf6" stroke="#ddd3bf" />
        <path className="paper-lines" d="M66 154 H118 M66 160 H128 M66 166 H96" stroke="#9e978a" strokeWidth="1.4" />
        <rect className="tw-dark" x="44" y="172" width="112" height="10" rx="5" fill="#1f2723" />
        <circle className="tw-knob" cx="42" cy="177" r="6" fill="#3a463f" />
        <circle className="tw-knob" cx="158" cy="177" r="6" fill="#3a463f" />
        <path className="tw-body" d="M36 220 L46 182 H154 L164 220 Z" fill="#2f3b35" />
        {[0, 1, 2].map((row) =>
          Array.from({ length: 9 - row }, (_, i) => (
            <circle key={`${row}-${i}`} className="tw-key" cx={62 + row * 5 + i * 10} cy={192 + row * 9} r="3.6" fill="#ede6d3" stroke="#1d2420" strokeWidth="1" />
          )),
        )}
        {/* lights-off: cobwebs */}
        <g className="dark-only cobweb" stroke="#bfb8c9" strokeWidth=".7" fill="none" opacity=".75">
          <path d="M36 182 L36 210 M36 182 L64 182 M36 182 L56 202 M36 182 L46 208 M36 182 L62 192" />
          <path d="M36 190 Q42 189 44 184 M36 198 Q47 197 52 186 M36 206 Q52 204 60 188" />
          <path d="M164 182 L164 204 M164 182 L140 182 M164 182 L146 198 M164 182 L156 204" />
          <path d="M164 190 Q158 189 156 184 M164 198 Q152 196 148 186" />
        </g>
      </g>

      <g className="hand hand-l">
        <path className="sleeve" d="M44 222 Q52 196 74 190" stroke="#8c5f7e" strokeWidth="14" strokeLinecap="round" fill="none" />
        <ellipse className="skin" cx="78" cy="190" rx="9" ry="7" fill="#f3caa8" />
        <path className="finger" d="M84 188 L90 182" stroke="#f3caa8" strokeWidth="4" strokeLinecap="round" />
        <path className="dark-only claw" d="M90 182 L93 177" stroke="#2a1d1f" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="hand hand-r">
        <path className="sleeve" d="M156 222 Q148 196 126 190" stroke="#8c5f7e" strokeWidth="14" strokeLinecap="round" fill="none" />
        <ellipse className="skin" cx="122" cy="190" rx="9" ry="7" fill="#f3caa8" />
        <path className="finger" d="M116 188 L110 182" stroke="#f3caa8" strokeWidth="4" strokeLinecap="round" />
        <path className="dark-only claw" d="M110 182 L107 177" stroke="#2a1d1f" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}
