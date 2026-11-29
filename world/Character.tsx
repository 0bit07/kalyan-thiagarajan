// Kalyan — ink-outline editorial illustration, matched to his character sheet:
// wavy voluminous black hair, dark rectangular glasses, full trimmed beard,
// navy floral camp-collar shirt (open), gold chain, beige paint-splattered shorts,
// brown lace-up boots, smartwatch + red thread bracelet, grey over-ear headphones.
// viewBox 0 0 300 820 · feet rest on y = 800.

export type Pose = 'idle' | 'walk' | 'point' | 'wave';

const INK = '#1B1513';
const SKIN = '#D9A07A';
const SKIN_SH = '#BE8160';
const BLUSH = '#E07F6A';
const HAIR = '#141826';
const HAIR_HI = '#2E3550';
const BEARD = '#171A26';
const NAVY = '#1C2340';
const NAVY_SH = '#151A31';
const SHORTS = '#DCC7A1';
const SHORTS_SH = '#C4AD86';
const BOOT = '#8B4A26';
const BOOT_SH = '#6B3519';
const GOLD = '#E2B04A';
const PHONES = '#A9AFB6';
const PHONES_D = '#7D838B';

const ink = { stroke: INK, strokeWidth: 3.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const thin = { stroke: INK, strokeWidth: 2.2, strokeLinecap: 'round' as const, fill: 'none' };

export const CHAR_VB = { w: 300, h: 820, feet: 800, top: 14 };

function Floral({ id }: { id: string }) {
  return (
    <pattern id={id} width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
      <rect width="64" height="64" fill={NAVY} />
      {/* leaves */}
      <path d="M8,40 Q16,30 26,34 Q16,40 8,40 Z" fill="#7FA898" />
      <path d="M40,8 Q48,0 56,6 Q46,12 40,8 Z" fill="#94B8A6" />
      <path d="M44,52 Q52,46 60,52 Q52,56 44,52 Z" fill="#6E9787" />
      <path d="M12,40 L22,35 M44,8 L54,5" stroke="#4E6F63" strokeWidth="1" />
      {/* flowers */}
      <g fill="#E8A9C2">
        <circle cx="22" cy="18" r="5" />
        <circle cx="29" cy="16" r="5" />
        <circle cx="27" cy="24" r="5" />
        <circle cx="19" cy="25" r="5" />
      </g>
      <circle cx="24" cy="21" r="2.6" fill="#B65E85" />
      <g fill="#F2C4D4">
        <circle cx="50" cy="34" r="3.6" />
        <circle cx="55" cy="38" r="3.6" />
        <circle cx="49" cy="40" r="3.6" />
      </g>
      <circle cx="51" cy="37" r="1.8" fill="#B65E85" />
      <circle cx="6" cy="6" r="2.4" fill="#D98FAF" />
      <circle cx="36" cy="54" r="2" fill="#F2C4D4" />
    </pattern>
  );
}

export function Character({ pose, className = '', uid = 'k' }: { pose: Pose; className?: string; uid?: string }) {
  const fl = `url(#floral-${uid})`;
  return (
    <svg className={`char char--${pose} ${className}`} viewBox="0 0 300 820" aria-label="Illustration of Kalyan" role="img">
      <defs>
        <Floral id={`floral-${uid}`} />
      </defs>
      <g className="char-body">
        {/* ---------- BACK LEG ---------- */}
        <g className="limb leg leg-l">
          <path d="M106,560 L146,560 L144,650 Q144,700 140,744 L112,744 Q108,700 108,650 Z" fill={SKIN_SH} {...ink} />
          <path d="M116,640 Q124,646 132,640" {...thin} />
          <path d="M120,690 L128,700 M124,688 L130,694" stroke="#3A2A22" strokeWidth="1.8" strokeLinecap="round" />
          <Boot cx={124} dark />
          <path d="M100,428 L154,428 L152,566 Q128,574 102,566 Z" fill={SHORTS_SH} {...ink} />
          <path d="M106,540 Q128,548 150,540" {...thin} />
          <path d="M120,470 L122,520" {...thin} opacity="0.6" />
        </g>

        {/* ---------- BACK ARM ---------- */}
        <g className="limb arm arm-l">
          <path d="M78,262 L76,402 L100,404 L104,268 Z" fill={SKIN_SH} {...ink} />
          <path d="M84,330 Q88,348 86,366" stroke="#A86C4E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          {/* red thread */}
          <path d="M75,392 Q88,398 101,394" stroke="#C8322E" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M75,398 Q88,404 101,400" stroke="#E04A3F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M76,402 Q66,432 76,446 Q92,454 100,436 L100,404 Z" fill={SKIN_SH} {...ink} />
          <path d="M80,436 L82,446 M88,438 L90,448" {...thin} />
          {/* short sleeve */}
          <path d="M108,222 Q80,226 70,250 L66,290 L106,298 L112,250 Z" fill={fl} {...ink} />
          <path d="M66,284 L106,292" stroke={INK} strokeWidth="3" />
        </g>

        {/* ---------- FRONT LEG ---------- */}
        <g className="limb leg leg-r">
          <path d="M156,560 L198,560 L196,650 Q196,700 192,744 L162,744 Q158,700 158,650 Z" fill={SKIN} {...ink} />
          <path d="M166,640 Q176,648 188,640" {...thin} />
          <path d="M184,604 Q188,620 186,632" stroke={SKIN_SH} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M170,690 L180,702 M176,686 L182,694 M168,700 L174,704" stroke="#3A2A22" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="186" cy="712" r="3" fill={INK} />
          <Boot cx={176} />
          <path d="M150,428 L206,428 L204,566 Q178,574 152,566 Z" fill={SHORTS} {...ink} />
          <path d="M156,540 Q178,548 202,540" {...thin} />
          <path d="M196,436 L198,500 M170,470 Q176,500 172,524" {...thin} opacity="0.6" />
          {/* paint splatters */}
          <path d="M170,500 q8,-10 16,-2 q6,8 -4,12 q-10,6 -14,-4 z M190,520 l6,4 l-3,5 z" fill={INK} />
          <circle cx="164" cy="530" r="3" fill={INK} />
          <circle cx="196" cy="486" r="2.2" fill={INK} />
        </g>

        {/* ---------- TORSO ---------- */}
        <g className="char-torso">
          <path d="M134,172 L134,214 Q152,224 172,214 L170,170 Z" fill={SKIN_SH} {...ink} />
          {/* shorts waistband peeking (back leg already drawn) */}
          {/* shirt body */}
          <path
            d="M152,206 L116,214 Q90,222 82,244 L80,330 Q78,400 84,448 L220,448 Q226,400 222,330 L220,244 Q212,222 186,214 L166,208 Z"
            fill={fl}
            {...ink}
          />
          <path d="M198,230 Q214,244 216,270 L218,330 Q222,400 216,444 L200,444 Q208,380 204,300 Q202,256 198,230 Z" fill={NAVY_SH} opacity="0.55" />
          {/* deep open V showing chest */}
          <path d="M136,214 L156,300 L176,214 Q156,226 136,214 Z" fill={SKIN} {...ink} strokeWidth={3} />
          <path d="M148,250 Q156,262 164,250" stroke={SKIN_SH} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M152,268 L153,282 M158,270 L158,284" stroke="#3A2A22" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          {/* gold chain */}
          <path d="M138,216 Q156,248 174,216" stroke="#8A6A22" strokeWidth="4.4" fill="none" />
          <path d="M138,216 Q156,248 174,216" stroke={GOLD} strokeWidth="2.8" fill="none" strokeDasharray="4 2" />
          {/* camp collar */}
          <path d="M150,204 L120,212 L132,246 L150,232 L138,214 Z" fill={fl} {...ink} strokeWidth={3} />
          <path d="M164,204 L194,212 L182,246 L164,232 L176,214 Z" fill={fl} {...ink} strokeWidth={3} />
          {/* placket + buttons */}
          <path d="M156,300 L154,446" {...thin} stroke="#0D1022" />
          {[330, 378, 424].map((y) => (
            <circle key={y} cx={155} cy={y} r="3" fill="#F3EEE4" stroke={INK} strokeWidth="1.4" />
          ))}
          {/* sketchy fold marks */}
          <path d="M98,320 Q102,342 98,364 M110,392 L114,418 M190,320 Q194,338 192,354 M182,400 L188,426" stroke="#E9E2F2" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.65" />
          <path d="M84,448 L220,448" stroke={INK} strokeWidth="3.6" />
        </g>

        {/* ---------- FRONT ARM ---------- */}
        <g className="limb arm arm-r">
          <path d="M200,266 L204,402 L230,400 L226,262 Z" fill={SKIN} {...ink} />
          <path d="M214,320 Q218,342 216,362" stroke={SKIN_SH} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M208,300 L212,306 M216,298 L218,304" stroke="#3A2A22" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          {/* smartwatch */}
          <rect x="201" y="378" width="32" height="12" rx="4" fill="#4A4F58" {...ink} strokeWidth={2.4} />
          <rect x="207" y="373" width="20" height="22" rx="5" fill="#9AA0A8" {...ink} strokeWidth={2.4} />
          <rect x="210" y="376" width="14" height="16" rx="3" fill="#1B1F27" />
          <path d="M204,400 Q196,432 208,446 Q226,452 232,432 L230,400 Z" fill={SKIN} {...ink} />
          <path d="M210,434 L212,446 M218,436 L220,448 M226,432 L229,442" {...thin} />
          {/* short sleeve */}
          <path d="M192,222 Q222,226 232,250 L236,290 L196,298 L190,250 Z" fill={fl} {...ink} />
          <path d="M196,292 L236,284" stroke={INK} strokeWidth="3" />
        </g>

        {/* ---------- HEAD ---------- */}
        <g className="char-head">
          {/* headphone band behind the hair */}
          <path d="M104,118 Q96,40 152,32 Q206,36 202,112" fill="none" stroke={INK} strokeWidth="14" strokeLinecap="round" />
          <path d="M104,118 Q96,40 152,32 Q206,36 202,112" fill="none" stroke={PHONES} strokeWidth="8" strokeLinecap="round" />
          <rect x="192" y="98" width="18" height="44" rx="8" fill={PHONES_D} {...ink} strokeWidth={3} />

          <path d="M120,112 Q104,108 104,128 Q106,146 122,146 Z" fill={SKIN_SH} {...ink} />

          {/* face */}
          <path
            d="M120,90 Q114,148 128,172 Q144,194 166,192 Q188,188 195,160 Q201,136 199,102 Q195,72 160,70 Q126,70 120,90 Z"
            fill={SKIN}
            {...ink}
          />
          <path d="M187,94 Q199,110 197,140 Q195,164 184,180 Q191,150 187,94 Z" fill={SKIN_SH} opacity="0.55" />

          {/* rosy cheeks */}
          <ellipse cx="146" cy="138" rx="13" ry="7" fill={BLUSH} opacity="0.55" />
          <ellipse cx="190" cy="136" rx="6" ry="5" fill={BLUSH} opacity="0.45" />

          {/* full beard */}
          <path
            d="M121,122 Q118,166 136,184 Q152,200 170,198 Q190,194 196,164 L197,132 Q193,150 184,156 Q178,166 166,167 Q154,169 144,162 Q132,154 128,132 Z"
            fill={BEARD}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M132,172 Q136,180 142,184 M150,186 L152,192 M164,190 L165,196 M178,186 L180,191 M186,176 L189,180" stroke={HAIR_HI} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          {/* mustache */}
          <path d="M154,148 Q170,138 190,147 Q188,155 172,153 Q160,155 154,148 Z" fill={BEARD} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          {/* lips + smirk */}
          <path d="M160,157 Q172,154 184,156 Q178,164 170,164 Q162,163 160,157 Z" fill="#B8665A" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <path className="mouth" d="M160,158 Q172,160 186,154" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
          {/* nose */}
          <path d="M178,112 Q190,130 184,138 Q177,143 170,138" {...thin} strokeWidth={2.6} />
          <path d="M170,138 Q174,134 178,138" stroke={SKIN_SH} strokeWidth="2" fill="none" />

          {/* eyes (relaxed, half-lidded) */}
          <g className="eyes">
            <path d="M141,118 Q152,110 164,118 Q152,123 141,118 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
            <circle cx="155" cy="118" r="4.4" fill="#3A2416" />
            <circle cx="156.4" cy="116.6" r="1.4" fill="#FFFFFF" />
            <path d="M140,117 Q152,108 165,117" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M177,118 Q185,112 193,118 Q185,122 177,118 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
            <circle cx="187" cy="117.6" r="3.4" fill="#3A2416" />
            <circle cx="188.2" cy="116.4" r="1" fill="#FFFFFF" />
            <path d="M176,117 Q185,110 194,117" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </g>
          {/* thick brows */}
          <path d="M136,102 Q152,92 169,99" stroke={HAIR} strokeWidth="7.5" strokeLinecap="round" fill="none" />
          <path d="M177,99 Q188,94 198,101" stroke={HAIR} strokeWidth="6.5" strokeLinecap="round" fill="none" />

          {/* dark rectangular glasses */}
          <g>
            <rect x="134" y="104" width="37" height="27" rx="5" fill="#BFD8E8" fillOpacity="0.16" stroke="#20232B" strokeWidth="5.5" />
            <rect x="175" y="104" width="25" height="26" rx="4" fill="#BFD8E8" fillOpacity="0.16" stroke="#20232B" strokeWidth="5.5" />
            <path d="M171,113 Q173,109 175,113" stroke="#20232B" strokeWidth="4" fill="none" />
            <path d="M134,110 L118,114" stroke="#20232B" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M140,124 L149,110 M146,128 L157,112" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            <path d="M181,123 L189,111" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
          </g>

          {/* wavy voluminous hair */}
          <path d="M117,112 Q110,94 118,80 L130,88 Q124,98 124,112 Z" fill="#23283A" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path
            d="M118,92 Q100,74 112,52 Q118,34 138,30 Q146,14 168,16 Q188,12 200,26 Q220,28 224,48 Q234,62 224,80 Q220,94 206,98 Q206,104 200,108 Q196,94 188,88 Q190,80 182,76 Q172,84 160,80 Q150,86 140,84 Q132,92 126,90 Q122,94 118,92 Z"
            fill={HAIR}
            {...ink}
          />
          {/* wave flicks + sheen */}
          <path d="M126,58 Q138,40 156,44 Q170,30 190,38" stroke={HAIR_HI} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M134,74 Q150,58 168,64 Q186,52 206,62" stroke={HAIR_HI} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M196,30 Q212,36 214,52" stroke={HAIR_HI} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M150,84 Q158,74 166,82 M182,78 Q192,72 196,84" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M108,66 Q100,60 104,52 M222,46 Q230,40 232,46 M214,24 Q220,16 226,20" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />

          {/* near headphone cup */}
          <g>
            <rect x="92" y="98" width="32" height="58" rx="13" fill={PHONES} {...ink} />
            <rect x="100" y="106" width="16" height="42" rx="7" fill={PHONES_D} stroke={INK} strokeWidth="2" />
            <path d="M96,110 Q96,100 104,100" stroke="#FFFFFF" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.8" />
            <circle cx="108" cy="140" r="2.6" fill="#FF4655" />
          </g>
        </g>
      </g>
    </svg>
  );
}

function Boot({ cx, dark = false }: { cx: number; dark?: boolean }) {
  const c = cx;
  const body = dark ? BOOT_SH : BOOT;
  return (
    <g>
      {/* shaft */}
      <path d={`M${c - 18},722 L${c + 18},722 L${c + 20},768 L${c - 20},768 Z`} fill={body} {...ink} />
      <path d={`M${c - 18},722 L${c + 18},722 L${c + 18},732 L${c - 18},732 Z`} fill={BOOT_SH} {...ink} strokeWidth={2.6} />
      {/* foot */}
      <path
        d={`M${c - 22},764 L${c + 16},764 Q${c + 40},768 ${c + 50},782 L${c + 50},792 L${c - 24},792 Z`}
        fill={body}
        {...ink}
      />
      <path d={`M${c + 22},770 Q${c + 36},774 ${c + 42},784`} stroke="#B06A3E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {/* sole */}
      <path d={`M${c - 26},792 L${c + 52},792 L${c + 52},800 L${c - 26},800 Z`} fill="#2A1C14" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* laces */}
      <path
        d={`M${c - 6},734 L${c + 10},742 M${c + 10},734 L${c - 6},742 M${c - 6},746 L${c + 12},754 M${c + 12},746 L${c - 6},754 M${c - 4},758 L${c + 16},766 M${c + 14},758 L${c - 2},766`}
        stroke="#F1E3C8"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
}
