/**
 * Testų katalogas iš tų pačių duomenų, kuriuos naudoja seed'as:
 * specifikacijos – src/lib/component-spec-data.ts, maitinimo šaltinių
 * variantai – src/lib/psu-variants.ts. Variantų id: `var_<handle>_<indeksas>`.
 */
import { COMPONENT_SPECS } from "../../../../lib/component-spec-data"
import { PSU_VARIANTS } from "../../../../lib/psu-variants"
import { LED_PSU_BY_VOLTAGE } from "../../engine/catalog-handles"
import { specOf, type Handle } from "../../engine/__tests__/kit-fixtures"
import type { Catalog, CatalogProduct, CatalogVariant } from "../types"

function variantsOf(handle: string): CatalogVariant[] {
  const psu = LED_PSU_BY_VOLTAGE.find((entry) => entry.handle === handle)
  if (!psu) {
    return [{ variantId: `var_${handle}_0`, title: "Standartinis", metadata: null }]
  }
  return PSU_VARIANTS[psu.voltageV as 5 | 12 | 24].map((variant, index) => ({
    variantId: `var_${handle}_${index}`,
    title: `${variant.currentA} A`,
    metadata: { rail_max_current_ma: Math.round(variant.currentA * 1000) },
  }))
}

export function buildCatalog(options: { without?: string[] } = {}): Catalog {
  const catalog = new Map<string, CatalogProduct>()
  for (const handle of Object.keys(COMPONENT_SPECS) as Handle[]) {
    if (!options.without?.includes(handle)) {
      catalog.set(handle, { handle, spec: specOf(handle), variants: variantsOf(handle) })
    }
  }
  return catalog
}

/** Rinkinio eilučių santrauka testams: handle → kiekis. */
export function quantities(items: Array<{ handle: string; quantity: number }>): Record<string, number> {
  return Object.fromEntries(items.map((entry) => [entry.handle, entry.quantity]))
}
