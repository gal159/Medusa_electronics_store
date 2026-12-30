import type { SVGProps } from "react"

/**
 * Parduotuvės antraštės ir pradžios puslapio piktogramos (iš studento maketo
 * `assets/svg`). Įterptos kaip JSX su `currentColor`, kad spalva keistųsi
 * kartu su tekstu (užvedus pelę, tamsiame mygtuke) be atskirų failų.
 */
type IconProps = SVGProps<SVGSVGElement>

const base = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const

export const MenuIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M2 5h20M2 12h20M2 19h20" />
  </svg>
)

export const SearchIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <circle cx="10" cy="10" r="7.5" />
    <path d="m15.4 15.4 6 6" />
  </svg>
)

export const UserIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <circle cx="12" cy="7" r="4.3" />
    <path d="M4 22a8 8 0 0 1 16 0" />
  </svg>
)

export const BagIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M4 7h16l1.5 15h-19zM8.5 9V5.5a3.5 3.5 0 0 1 7 0V9" />
  </svg>
)

export const ChevronDownIcon = (props: IconProps) => (
  <svg {...base} strokeWidth={3} {...props}>
    <path d="m5 9 7 7 7-7" />
  </svg>
)

export const ArrowRightIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M2 12h19m-7-7 7 7-7 7" />
  </svg>
)

export const ArrowUpRightIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M5 19 19 5M6 5h13v13" />
  </svg>
)

export const SlidersIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M1 5h22M1 12h22M1 19h22" />
    <g fill="white">
      <circle cx="14" cy="5" r="2.4" />
      <circle cx="7" cy="12" r="2.4" />
      <circle cx="17" cy="19" r="2.4" />
    </g>
  </svg>
)

export const CheckIcon = (props: IconProps) => (
  <svg {...base} stroke="#009530" strokeWidth={3.6} {...props}>
    <path d="m3 12 6 6L21 6" />
  </svg>
)

export const CheckCircleIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <circle cx="12" cy="12" r="12" stroke="none" fill="#009530" />
    <path stroke="white" strokeWidth={2.5} d="m6.5 12 3.6 3.6 7.5-7.5" />
  </svg>
)

/** Mikroschemos logotipas: išvadai juodi, kristalas žalias. */
export const LogoIcon = (props: IconProps) => (
  <svg {...base} strokeLinecap="butt" {...props}>
    <path d="M7 1v3m5-3v3m5-3v3M7 20v3m5-3v3m5-3v3M1 7h3m-3 5h3m-3 5h3M20 7h3m-3 5h3m-3 5h3" />
    <rect x="4" y="4" width="16" height="16" fill="white" />
    <path fill="#009b36" stroke="none" d="M8 8h8v8H8z" />
  </svg>
)

export const PlusIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M4 12h16M12 4v16" />
  </svg>
)

export const MinusIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M4 12h16" />
  </svg>
)

export const PencilIcon = (props: IconProps) => (
  <svg {...base} strokeWidth={1.8} {...props}>
    <path d="M4 16 16 4l4 4L8 20l-5 1zM13 7l4 4" />
  </svg>
)

export const TrashIcon = (props: IconProps) => (
  <svg {...base} strokeWidth={1.8} {...props}>
    <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
  </svg>
)

export const BulbIcon = (props: IconProps) => (
  <svg {...base} strokeWidth={1.8} {...props}>
    <path d="M9 18h6M10 21h4M9 15c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7z" />
  </svg>
)
