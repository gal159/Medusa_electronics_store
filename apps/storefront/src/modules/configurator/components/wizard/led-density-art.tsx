/**
 * Juostos tankio iliustracija: 20 cm juostos atkarpa su tiek šviesos taškų,
 * kiek jų būna tokio tankio juostoje (30 LED/m → 6, 60 → 12, 144 → 29).
 * Piešiama SVG, kad mastelis būtų tikslus ir nereikėtų nuotraukų teisių.
 * Studentas gali pakeisti savo nuotraukomis (žr. `photoSrc`).
 */
type Props = {
  density: "30" | "60" | "144" | "cob"
  /** Nebūtina: savo nuotrauka iš /public (pvz., /wizard/led-60.jpg). */
  photoSrc?: string
}

const SEGMENT_M = 0.2
const WIDTH = 240
const HEIGHT = 56
const STRIP_Y = 18
const STRIP_H = 20
// Spalvotos juostos taškai – kiekvienas savo spalvos, kaip adresuojamoje juostoje
const PIXEL_COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#06b6d4", "#3b82f6", "#a855f7"]

export default function LedDensityArt({ density, photoSrc }: Props) {
  if (photoSrc) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photoSrc} alt="" className="h-14 w-full rounded-md object-cover" />
  }

  const count = density === "cob" ? 0 : Math.round(Number(density) * SEGMENT_M)
  const step = count ? WIDTH / count : 0
  const radius = Math.min(6, step * 0.32)

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-14 w-full"
      role="img"
      aria-label={density === "cob" ? "Vientisa šviesos linija" : `${count} šviesos taškai 20 cm juostos`}
    >
      <rect x={0} y={STRIP_Y} width={WIDTH} height={STRIP_H} rx={3} className="fill-ui-fg-base" opacity={0.85} />
      {density === "cob" ? (
        <>
          <rect x={4} y={STRIP_Y + 4} width={WIDTH - 8} height={STRIP_H - 8} rx={6} fill="#fde68a" opacity={0.35} />
          <rect x={6} y={STRIP_Y + 7} width={WIDTH - 12} height={STRIP_H - 14} rx={3} fill="#fef3c7" />
        </>
      ) : (
        Array.from({ length: count }, (_, index) => {
          const cx = step * (index + 0.5)
          const color = PIXEL_COLORS[index % PIXEL_COLORS.length]
          return (
            <g key={index}>
              <circle cx={cx} cy={STRIP_Y + STRIP_H / 2} r={radius * 1.9} fill={color} opacity={0.25} />
              <circle cx={cx} cy={STRIP_Y + STRIP_H / 2} r={radius} fill={color} />
            </g>
          )
        })
      )}
      <text x={0} y={HEIGHT - 2} className="fill-ui-fg-muted" fontSize={10}>
        20 cm
      </text>
    </svg>
  )
}
