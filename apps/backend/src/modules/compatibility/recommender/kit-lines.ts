/**
 * Kandidatinio rinkinio eilutės ir jų vertimas į variklio KitSnapshot.
 * Variantų logika ta pati kaip DB keliu (../variants.ts), todėl vedlio ir
 * konfigūratoriaus patikra mato tuos pačius duomenis.
 */
import type { KitSnapshot } from "../engine/types"
import { applyVariantOverrides, collectVariantAlternatives } from "../variants"
import type { Catalog, CatalogProduct, CatalogVariant, ItemRole } from "./types"

export interface KitLine {
  handle: string
  variantId: string
  quantity: number
  role: ItemRole
  /** Kandidato vieta pirmenybių sąraše (0 = labiausiai pageidaujamas). */
  preference: number
  addedByRule?: string
}

/** Kelių variantų maitinimo šaltiniui – mažiausios srovės variantas (R4 jį padidins, jei reikia). */
export function defaultVariant(product: CatalogProduct): CatalogVariant | null {
  const smallest = collectVariantAlternatives(toVariantRows(product.variants))[0]
  if (smallest) {
    return product.variants.find((variant) => variant.variantId === smallest.variantId) ?? null
  }
  return product.variants[0] ?? null
}

export function makeLine(
  catalog: Catalog,
  handle: string,
  role: ItemRole,
  options: { quantity?: number; preference?: number; addedByRule?: string } = {}
): KitLine | null {
  const product = catalog.get(handle)
  const variant = product ? defaultVariant(product) : null
  if (!product || !variant) {
    return null
  }
  return {
    handle,
    variantId: variant.variantId,
    quantity: options.quantity ?? 1,
    role,
    preference: options.preference ?? 0,
    addedByRule: options.addedByRule,
  }
}

export function toSnapshot(lines: KitLine[], catalog: Catalog): KitSnapshot {
  return {
    items: lines.map((line) => {
      const product = catalog.get(line.handle)!
      const variant = product.variants.find((entry) => entry.variantId === line.variantId)!
      return {
        itemId: line.variantId,
        quantity: line.quantity,
        spec: applyVariantOverrides(product.spec, variant),
        variantAlternatives: collectVariantAlternatives(toVariantRows(product.variants)),
      }
    }),
  }
}

export function lineTitle(line: KitLine, catalog: Catalog): string {
  const product = catalog.get(line.handle)!
  const variant = product.variants.find((entry) => entry.variantId === line.variantId)!
  return applyVariantOverrides(product.spec, variant).title
}

function toVariantRows(variants: CatalogVariant[]) {
  return variants.map((variant) => ({ id: variant.variantId, title: variant.title, metadata: variant.metadata }))
}
