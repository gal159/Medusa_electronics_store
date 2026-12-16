/**
 * Vedlio katalogo įkėlimas iš Medusa: publikuoti produktai su specifikacija
 * (module link product -> component_spec) ir visais variantais. Tai vienintelė
 * vedlio vieta, kuri skaito DB; pats vedlys (recommender/) yra grynas TS.
 */
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, ProductStatus } from "@medusajs/framework/utils"
import type { Catalog, CatalogProduct } from "./recommender"
import { toSpecSnapshot } from "./snapshot"

const CATALOG_FIELDS = [
  "id",
  "title",
  "handle",
  "variants.id",
  "variants.title",
  "variants.metadata",
  "component_spec.*",
  "component_spec.interfaces.*",
  "component_spec.power_rails.*",
  "component_spec.mcu.*",
]

type ProductRow = {
  id: string
  title: string
  handle: string
  variants?: Array<{ id: string; title: string | null; metadata: Record<string, unknown> | null }> | null
  component_spec?: Parameters<typeof toSpecSnapshot>[0] | null
}

export async function loadRecommenderCatalog(container: MedusaContainer): Promise<Catalog> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product",
    fields: CATALOG_FIELDS,
    filters: { status: ProductStatus.PUBLISHED },
  })

  const catalog = new Map<string, CatalogProduct>()
  for (const product of data as unknown as ProductRow[]) {
    // Prekė be specifikacijos ar be variantų vedliui netinka: variklis jos neįvertintų
    if (!product.component_spec || !product.variants?.length) {
      continue
    }
    catalog.set(product.handle, {
      handle: product.handle,
      spec: toSpecSnapshot(product.component_spec, product),
      variants: product.variants.map((variant) => ({
        variantId: variant.id,
        title: variant.title,
        metadata: variant.metadata,
      })),
    })
  }
  return catalog
}
