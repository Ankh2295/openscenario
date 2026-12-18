export function CafeScene({ small = false }: { small?: boolean }) {
  return (
    <svg
      className={`cafe-scene ${small ? 'scene-small' : ''}`}
      viewBox="0 0 640 390"
      role="img"
      aria-label="An illustrated neighborhood café with striped awnings, plants, and a sidewalk table"
    >
      <defs>
        <pattern id="brick" width="64" height="32" patternUnits="userSpaceOnUse">
          <path
            d="M0 0H64M0 32H64M32 0V16M0 16H64M0 16V32M64 16V32"
            stroke="#dedace"
            strokeWidth="1"
          />
        </pattern>
        <linearGradient id="glass" x2="1" y2="1">
          <stop stopColor="#92aba4" />
          <stop offset="1" stopColor="#c8d2ba" />
        </linearGradient>
      </defs>
      <ellipse cx="327" cy="359" rx="265" ry="15" fill="#d9d4c644" />
      <path d="M92 336H566" stroke="#c6bda8" strokeWidth="2" />
      <path d="M109 51H515V334H109Z" fill="#ece6d8" />
      <path d="M109 51H515V334H109Z" fill="url(#brick)" opacity=".8" />
      <path d="M98 43H526V58H98Z" fill="#e1d7c2" />
      <path d="M124 92H500V142H124Z" fill="#e9ddc7" stroke="#cfc1a6" strokeWidth="2" />
      <text
        x="312"
        y="126"
        textAnchor="middle"
        fill="#304e43"
        fontFamily="Georgia,serif"
        fontSize="28"
        letterSpacing="3"
      >
        the corner café
      </text>
      <path d="M138 171H333V315H138Z" fill="url(#glass)" stroke="#304e43" strokeWidth="7" />
      <path d="M237 171V315M138 231H333" stroke="#304e43" strokeWidth="5" />
      <path
        d="M163 187L187 187L163 213M265 251L286 251L265 272"
        stroke="#ffffff55"
        strokeWidth="4"
      />
      <path d="M362 170H469V334H362Z" fill="#36584b" />
      <path d="M374 182H457V292H374Z" fill="#a5bbb0" />
      <path d="M415 182V292M374 236H457" stroke="#36584b" strokeWidth="5" />
      <circle cx="451" cy="307" r="3" fill="#dcc18c" />
      <path d="M122 146H488L509 190H102Z" fill="#c47b60" />
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <path
          key={index}
          d={`M${145 + index * 62} 146H${176 + index * 62}L${188 + index * 65} 190H${155 + index * 65}Z`}
          fill="#f3e8cd"
        />
      ))}
      <path
        d="M102 190H509V199Q490 211 470 199Q449 211 429 199Q408 211 388 199Q367 211 347 199Q326 211 306 199Q285 211 265 199Q244 211 224 199Q203 211 183 199Q162 211 142 199Q121 211 102 199Z"
        fill="#ad654e"
      />
      <rect
        x="177"
        y="269"
        width="102"
        height="24"
        rx="3"
        fill="#f4ead5"
        transform="rotate(-3 177 269)"
      />
      <text
        x="229"
        y="285"
        textAnchor="middle"
        fill="#486151"
        fontFamily="sans-serif"
        fontSize="10"
        letterSpacing="2"
      >
        GOOD THINGS BREW
      </text>
      <path d="M93 300H132L128 334H97Z" fill="#bf7c5c" />
      <path
        d="M110 302V245M110 278Q73 263 89 248Q111 246 110 275M111 267Q149 248 135 233Q110 235 111 264M110 294Q77 286 81 271Q103 267 110 292"
        fill="#577c5b"
      />
      <path d="M483 300H525L518 334H489Z" fill="#cfaa78" />
      <path
        d="M503 305V258M504 283Q477 271 487 258Q504 260 504 279M504 273Q535 253 524 242Q503 249 504 273"
        fill="#5f805b"
      />
      <ellipse cx="308" cy="322" rx="39" ry="9" fill="#aa7955" />
      <path
        d="M308 324V353M291 357L308 350L326 357"
        stroke="#6b624f"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M254 310V343L240 356M254 337L268 354M356 310V343L370 356M356 337L343 354"
        stroke="#587363"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M240 312Q255 307 267 312M344 312Q357 307 370 312"
        stroke="#587363"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M295 308H309V318H295Z" fill="#efe9d9" />
      <path d="M309 309Q320 310 309 316" stroke="#efe9d9" strokeWidth="3" fill="none" />
      <path d="M300 302Q296 296 302 289" stroke="#b09b7b" strokeWidth="1.5" fill="none" />
      <path
        d="M537 286L553 337M553 286L537 337M537 286H553L562 323H529Z"
        fill="#496350"
        stroke="#2c473c"
        strokeWidth="2"
      />
      <text
        x="545"
        y="307"
        textAnchor="middle"
        fill="#f6edd6"
        fontSize="7"
        fontFamily="sans-serif"
        transform="rotate(0 545 307)"
      >
        OPEN
      </text>
      <path
        d="M48 333V249M48 280Q24 265 33 248Q50 248 48 276M49 264Q79 244 68 231Q48 235 49 264M48 305Q17 289 25 275Q47 277 48 303M49 296Q78 282 73 269Q49 272 49 296"
        stroke="#78916a"
        fill="#78916a"
        strokeWidth="3"
      />
      <rect x="34" y="323" width="29" height="18" rx="3" fill="#d1bb91" />
    </svg>
  );
}
