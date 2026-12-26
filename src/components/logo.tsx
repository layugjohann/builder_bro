import type { SVGProps } from "react";

const NAVY = "#0f3d7a";
const YELLOW = "var(--hot)";

const line = {
  stroke: "var(--ink)",
  strokeWidth: 4,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} satisfies SVGProps<SVGElement>;

/** A flexed arm, with the shoulder at the origin. */
function Arm() {
  return (
    <g fill="var(--panel)" {...line}>
      <path d="M-6-10C2-26 19-27 24-13C26-20 25-28 24-36L39-38C46-24 49-6 43 5C36 17 10 17-6 12Z" />
      <path d="M22-36C18-41 18-52 25-54C32-57 42-54 43-48C44-42 42-37 38-35C33-33 26-33 22-36Z" />
      <path d="M24-13C24-9 22-6 19-4" fill="none" />
      <path d="M22-45H31" fill="none" strokeWidth="3" />
    </g>
  );
}

/**
 * Shelf Bro, the logo: a flexing bookcase in a hard hat and shades. It follows
 * the theme, but the face stays pale and the shades dark, because pale shades
 * read as eyes. The app icons (`src/app/icon.svg`, `apple-icon.png` and
 * `favicon.ico`) show only his head, since the whole figure is lost at 16px.
 */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 160 134" aria-hidden="true">
      <g transform="translate(108 78)">
        <Arm />
      </g>
      <g transform="translate(52 78) scale(-1 1)">
        <Arm />
      </g>

      {/* Bookcase: feet, carcass, face, shelves */}
      <path d="M52 124V130M108 124V130" {...line} strokeWidth="7" />
      <rect x="46" y="44" width="68" height="80" rx="2" fill="var(--panel)" {...line} />
      <path d="M46 46H114V78H46Z" style={{ fill: "light-dark(#ffffff, #dfeaff)" }} {...line} />
      <path d="M46 101H114" {...line} />

      {/* Shades */}
      <path
        d="M56 56H104L102 64Q101 70 94 70H89Q84 70 82 62H78Q76 70 71 70H66Q59 70 58 64Z"
        fill={NAVY}
      />

      {/* Books and a box */}
      <path d="M56 99V86M63 99V84M70 99V88" {...line} />
      <rect x="88" y="108" width="16" height="14" fill={YELLOW} {...line} strokeWidth="3" />

      {/* Hard hat */}
      <g transform="translate(80 50)" fill={YELLOW} {...line}>
        <path d="M-27-7C-27-30-15-40 0-40S27-30 27-7Z" />
        <path
          d="M-16-12C-16-22-14-28-11-32M16-12C16-22 14-28 11-32"
          fill="none"
          stroke={NAVY}
          strokeWidth="3"
        />
        <path d="M-6-9V-41Q-6-45-2-45H2Q6-45 6-41V-9Z" />
        <rect x="-34" y="-10" width="68" height="10" rx="5" />
      </g>
    </svg>
  );
}
