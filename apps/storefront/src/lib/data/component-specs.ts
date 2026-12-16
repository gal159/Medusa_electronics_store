"use server"

import { sdk } from "@lib/config"
import type { StoreComponentSpec } from "@modules/products/components/technical-spec/types"

import { getCatalogCacheOptions } from "./cookies"

/**
 * Produkto techninė specifikacija (FR-2). Specifikacijos nebuvimas ar API
 * klaida neturi sugadinti produkto puslapio, todėl grąžinamas `null`.
 */
export async function getComponentSpec(productId: string): Promise<StoreComponentSpec | null> {
  return sdk.client
    .fetch<{ component_spec: StoreComponentSpec | null }>("/store/component-specs", {
      method: "GET",
      query: { product_id: productId },
      next: await getCatalogCacheOptions("component-specs"),
      cache: "force-cache",
    })
    .then(({ component_spec }) => component_spec)
    .catch(() => null)
}
