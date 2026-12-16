import LocalizedClientLink from "@modules/common/components/localized-client-link"

import { publicNote, specRows } from "./spec-rows"
import type { StoreComponentSpec } from "./types"

type TechnicalSpecProps = {
  spec: StoreComponentSpec | null
}

/**
 * Produkto puslapio skiltis „Techninė specifikacija“ (FR-2). Duomenys tie
 * patys, kuriais remiasi suderinamumo patikra, todėl pirkėjas mato, iš kur
 * kyla konfigūratoriaus išvados, ir gali atsiversti gamintojo datasheet.
 */
const TechnicalSpec = ({ spec }: TechnicalSpecProps) => {
  if (!spec) {
    return (
      <div className="text-small-regular py-8" data-testid="technical-spec-missing">
        <p>
          Šiai prekei techninė specifikacija dar neįvesta, todėl konfigūratorius jos
          suderinamumo netikrina.
        </p>
      </div>
    )
  }

  const note = publicNote(spec.notes)

  return (
    <div className="text-small-regular py-8 flex flex-col gap-y-4" data-testid="technical-spec">
      <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 gap-y-2">
        {specRows(spec).map((row) => (
          <div key={row.label} className="contents" data-testid="spec-row">
            <dt className="font-semibold">{row.label}</dt>
            <dd className="break-words">{row.value}</dd>
          </div>
        ))}
      </dl>

      {note && <p className="text-ui-fg-subtle">{note}</p>}

      <div className="flex flex-col gap-y-1">
        {spec.datasheet_url ? (
          <a
            href={spec.datasheet_url}
            target="_blank"
            rel="noreferrer"
            className="text-ui-fg-interactive hover:underline"
            data-testid="datasheet-link"
          >
            Gamintojo duomenų lapas (datasheet)
          </a>
        ) : (
          <span className="text-ui-fg-subtle">Duomenų lapas dar nenurodytas</span>
        )}
        {spec.datasheet_note && (
          <span className="text-ui-fg-subtle">Šaltinis: {spec.datasheet_note}</span>
        )}
      </div>

      <LocalizedClientLink href="/configurator" className="text-ui-fg-interactive hover:underline">
        Patikrinti suderinamumą konfigūratoriuje
      </LocalizedClientLink>
    </div>
  )
}

export default TechnicalSpec
