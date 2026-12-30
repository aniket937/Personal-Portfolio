import s from "./activity.module.css";

export function Octocat() {
  return (
    <svg
      className={s.cat}
      viewBox="0 0 208 138"
      fill="#0c1421"
      stroke="#b5d6f5"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <ellipse
        cx="110"
        cy="129"
        rx="83"
        ry="4"
        fill="#7099bf"
        opacity=".2"
        stroke="none"
      />
      <g className={s.wave}>
        <path d="M83 98C51 109 57 78 36 76C25 75 20 83 27 85C47 85 38 128 83 110Z" />
        <g fill="#73bff7" stroke="none">
          <circle cx="31" cy="81" r="1.8" />
          <circle cx="39" cy="84" r="2" />
          <circle cx="45" cy="91" r="2.3" />
          <circle cx="50" cy="99" r="2.5" />
          <circle cx="57" cy="106" r="2.5" />
          <circle cx="66" cy="109" r="2.5" />
        </g>
      </g>
      <path d="M85 75Q76 82 76 98C76 121 52 116 55 124C58 131 78 127 84 116C84 124 73 127 80 130Q94 134 98 114C100 133 118 133 119 128Q107 119 111 112Q119 124 137 119L134 109Q118 110 118 94Q118 81 109 75Z" />
      <g className={s.head}>
        {/* Scaled head contour from the supplied GitHub SVG. */}
        <path d="M85 85c-17.8-2-36.4-8.9-36.4-39.5 0-8.7 3.1-15.9 8.2-21.5-.8-2-3.6-10.2.8-21.2 0 0 6.7-2.1 22 8.2 6.4-1.8 13.2-2.7 20-2.7s13.6.9 20 2.7c15.3-10.4 22-8.2 22-8.2 4.4 11 1.6 19.2.8 21.2 5.1 5.6 8.2 12.7 8.2 21.5 0 30.7-18.7 37.5-36.5 39.5Q100 87 85 85Z" />
        <path
          d="M56 58Q37 55 19 59M56 62Q36 63 24 69M145 58Q164 55 182 59M145 62Q163 62 177 69"
          fill="none"
          strokeWidth="1.2"
        />
        <path
          d="M62 58C62 32 83 41 100 41S138 32 138 58Q138 79 100 79T62 58Z"
          fill="#ffcfaf"
          stroke="none"
        />
        <g className={s.eyes} stroke="#fff" strokeWidth="2.2" fill="#713d32">
          {[80, 120].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="56" rx="7" ry="10" />
              <circle cx={x + 1} cy="53" r="2" fill="white" stroke="none" />
            </g>
          ))}
        </g>
        <circle cx="100" cy="63" r="2.3" fill="#904b44" stroke="none" />
        <path
          d="M95 68Q100 75 105 68"
          stroke="#904b44"
          fill="none"
          strokeWidth="2"
        />
      </g>
      <path
        className={s.tap}
        d="M88 98Q93 118 128 108Q135 107 134 114Q133 122 114 122Q86 123 82 109"
      />
      <path d="M112 123H187L184 128H115Z" fill="#84a4c8" />
      <path
        d="M133 123L143 88Q144 85 147 85H195Q199 85 197 90L187 123Z"
        fill="#243b56"
      />
      <path
        d="M161 99L155 104L159 109M176 99L180 104L173 109M171 96L163 112"
        stroke="#d8edff"
        strokeWidth="2.5"
        fill="none"
      />
    </svg>
  );
}
