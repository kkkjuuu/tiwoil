export function Monster({ kind = 0 }: { kind?: number }) {
  const [base, light, shade] = [
    ["#8745ea", "#cda8ff", "#482093"],
    ["#009f92", "#8bfff0", "#055461"],
    ["#ed793a", "#ffda7f", "#9b3e32"],
    ["#436ef3", "#98ecff", "#142e84"],
  ][kind % 4];
  return (
    <svg aria-hidden viewBox="0 0 120 110" className="monster">
      <ellipse cx="60" cy="98" rx="41" ry="6" fill={shade} opacity=".15" />
      <g stroke={shade} strokeWidth="3" strokeLinejoin="round">
        <path
          fill={base}
          d="M35 60Q2 48 8 75L26 69L36 81M85 60Q118 48 112 75L94 69L84 81"
        />
        <path
          fill="#ffca43"
          d={
            kind === 3
              ? "M54 24V13H49V4H71V13H66V24Z"
              : kind === 0
                ? "M31 43Q9 42 16 10Q26 26 44 24M89 43Q111 42 104 10Q94 26 76 24"
                : kind === 1
                  ? "M29 35Q-2 10 19 5Q31 4 39 31M81 31Q89 4 101 5Q122 10 91 35"
                  : "M36 33L29 8L51 17L60 3L70 17L92 8L84 34Z"
          }
        />
        <path
          fill={base}
          d="M19 62Q18 21 57 20Q99 17 101 63Q106 104 61 94Q15 105 19 62Z"
        />
        <path stroke="none" fill={light} d="M29 49Q32 21 67 27Q43 29 29 49" />
        <path
          fill="white"
          d="M32 47L53 56Q46 78 32 61ZM88 47L67 56Q74 78 88 61Z"
        />
        <path fill={shade} d="M45 72Q60 79 75 72Q60 97 45 72" />
        <path
          fill="white"
          stroke="none"
          d="M48 73L56 75L52 81M72 73L64 75L68 81"
        />
        <path
          fill={light}
          d="M26 94Q30 78 44 91Q52 103 26 98ZM94 94Q90 78 76 91Q68 103 94 98Z"
        />
      </g>
    </svg>
  );
}
export function Art({ i }: { i: number }) {
  if (!i) return <Monster />;
  return (
    <svg aria-hidden viewBox="0 0 110 105">
      {i === 1 ? (
        <g>
          <rect x="22" y="42" width="80" height="51" rx="20" fill="#a6cefe" />
          <path
            fill="#3575ea"
            d="M17 29Q17 14 36 14H72Q93 14 93 35V56Q93 77 73 77H49L26 92L28 74Q17 70 17 54Z"
          />
          <rect x="25" y="23" width="60" height="45" rx="17" fill="#fff" />
          <path
            stroke="#2154ba"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            d="M40 39v7M69 39v7M49 52q6 8 12 0"
          />
          <path
            fill="#ffba23"
            d="M90 1Q92 15 104 17Q92 19 90 32Q87 19 75 17Q87 15 90 1"
          />
        </g>
      ) : i === 2 ? (
        <g>
          <path
            stroke="#08645c"
            strokeWidth="12"
            fill="none"
            d="M18 71V53C18 0 92 0 92 53V71"
          />
          <path
            stroke="#36d4b2"
            strokeWidth="10"
            fill="none"
            d="M15 60V50C15 -4 95 -4 95 50V60"
          />
          {[8, 74].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="49"
                width="29"
                height="42"
                rx="13"
                fill="#049886"
              />
              <rect
                x={x + 5}
                y="48"
                width="15"
                height="37"
                rx="7"
                fill="#4ae5bf"
              />
            </g>
          ))}
          <path fill="#069680" d="M54 39L69 35V45L59 48V63A8 7 0 1 1 54 56Z" />
        </g>
      ) : (
        <g transform="rotate(9 55 55)">
          <rect x="20" y="14" width="68" height="84" rx="10" fill="#ffb029" />
          <rect x="25" y="19" width="58" height="73" rx="7" fill="#fff" />
          <path
            d="M37 39H70M37 52H63M37 65H55M37 78H52"
            stroke="#eca341"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="37" y="8" width="33" height="17" rx="6" fill="#ff882e" />
          <path fill="#ff872d" d="M61 75L88 29L101 37L73 82L58 90Z" />
          <path fill="#773f20" d="M58 90L61 75L73 82Z" />
        </g>
      )}
    </svg>
  );
}
