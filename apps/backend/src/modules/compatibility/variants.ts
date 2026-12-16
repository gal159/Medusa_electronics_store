/**
 * Varianto lygmens duomenys (pvz., maitinimo šaltinio 2–10 A variantai).
 * Gryna logika be Medusa importų: ją naudoja ir snapshot.ts (DB keliu), ir
 * vedlys (recommender), kuris rinkinį sudaro iš jau įkelto katalogo.
 */
import type { ComponentSpecSnapshot, VariantAlternative } from "./engine/types"

/**
 * Kiti tos pačios prekės variantai su kita bėgelio srovės riba (pvz.,
 * maitinimo šaltinis 2–20 A), surikiuoti didėjančiai. R4 iš jų parenka
 * mažiausią pakankamą, kai bėgelis perkrautas.
 */
export function collectVariantAlternatives(
  variants: Array<{ id: string; title?: string | null; metadata?: Record<string, unknown> | null } | null> | null | undefined
): VariantAlternative[] {
  return (variants ?? [])
    .flatMap((variant) => {
      const railMaxCurrentMa = variant?.metadata?.rail_max_current_ma
      return variant && typeof railMaxCurrentMa === "number" && railMaxCurrentMa > 0
        ? [{ variantId: variant.id, title: variant.title ?? variant.id, railMaxCurrentMa }]
        : []
    })
    .sort((a, b) => a.railMaxCurrentMa - b.railMaxCurrentMa)
}

/**
 * Varianto lygmens techniniai duomenys. Kai prekės variantai skiriasi
 * parametru (pvz., maitinimo šaltinio srovė 2–10 A), prekės specifikacija jo
 * neturi, o variantas saugo `metadata.rail_max_current_ma`. Grąžinama nauja
 * specifikacija su perrašyta bėgelių srovės riba ir pavadinimu su varianto
 * pavadinimu, kad pranešimai rodytų, apie kurį variantą kalbama.
 */
export function applyVariantOverrides(
  spec: ComponentSpecSnapshot,
  variant: { title?: string | null; metadata?: Record<string, unknown> | null }
): ComponentSpecSnapshot {
  const railMaxCurrentMa = variant.metadata?.rail_max_current_ma
  const hasRailOverride = typeof railMaxCurrentMa === "number" && railMaxCurrentMa > 0
  const showVariantTitle = Boolean(variant.title) && variant.title !== "Standartinis"

  if (!hasRailOverride && !showVariantTitle) {
    return spec
  }

  return {
    ...spec,
    title: showVariantTitle ? `${spec.title} (${variant.title})` : spec.title,
    powerRails: hasRailOverride
      ? spec.powerRails.map((rail) => ({ ...rail, maxCurrentMa: railMaxCurrentMa }))
      : spec.powerRails,
  }
}
