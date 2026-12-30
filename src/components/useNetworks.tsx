import { links } from "../data/sections";
import { useContent } from "./ContentProvider";
export function useNetworks() {
  const { profile } = useContent();
  const networks = [
    ["GitHub", profile.github, "#333943", <path key="gh" d={links[2][2]} />],
    [
      "LinkedIn",
      profile.linkedin,
      "#0274b3",
      <path
        key="in"
        fillRule="evenodd"
        d="M3 1h18q2 0 2 2v18q0 2-2 2H3q-2 0-2-2V3q0-2 2-2M4 9h3.4v11H4zm1.7-5.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M10 9v11h3.4v-6q0-2.3 1.9-2.3t1.8 2.4V20h3.4v-6.6q0-4.7-4-4.7-2.1 0-3.2 1.8V9Z"
      />,
    ],
    [
      "Instagram",
      profile.instagram,
      "linear-gradient(45deg,#fa791d,#c13584,#5351cf)",
      <g key="ig" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="2" width="20" height="20" rx="6" />
        <circle cx="12" cy="12" r="4.6" />
        <circle cx="18" cy="6" r=".5" />
      </g>,
    ],
    [
      "X",
      profile.x,
      "#000",
      <path
        key="x"
        fillRule="evenodd"
        d="M1 2h6.7l5.6 7.6L20 2h2.3l-8 9L23 22h-6.8l-6-7.9L3.2 22H1l8.1-9.3Zm3.5 1.7L17 20.3h2.5L6.8 3.7Z"
      />,
    ],
  ] as const;
  return networks;
}
