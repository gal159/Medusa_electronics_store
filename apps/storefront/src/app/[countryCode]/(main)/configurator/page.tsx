import { Metadata } from "next"
import { notFound } from "next/navigation"

import { listConfiguratorData, listKitPresets } from "@lib/data/configurator"
import { getRegion } from "@lib/data/regions"
import ConfiguratorTemplate from "@modules/configurator/templates"

export const metadata: Metadata = {
  title: "Rinkinio konfigūratorius",
  description:
    "Sudarykite mikrovaldiklio projekto rinkinį ir patikrinkite komponentų suderinamumą pagal gamintojų technines specifikacijas.",
}

/** `?kit=variantas:kiekis,…` (pvz., iš vedlio „Noriu pakeisti“) → pradinis rinkinys. */
function parseKitParam(value: string | string[] | undefined): Record<string, number> {
  const raw = Array.isArray(value) ? value[0] : value
  const selection: Record<string, number> = {}
  for (const entry of raw?.split(",") ?? []) {
    const [variantId, quantityText] = entry.split(":")
    const quantity = Number(quantityText ?? 1)
    if (variantId && Number.isInteger(quantity) && quantity > 0 && quantity <= 100) {
      selection[variantId] = quantity
    }
  }
  return selection
}

export default async function ConfiguratorPage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { countryCode } = await props.params
  const { kit } = await props.searchParams
  const region = await getRegion(countryCode)

  if (!region) {
    notFound()
  }

  const [{ products, categories }, presets] = await Promise.all([
    listConfiguratorData(countryCode),
    listKitPresets(),
  ])

  // Nežinomi variantų id atmetami, kad URL negalėtų įdėti neegzistuojančių prekių
  const knownVariants = new Set(products.map((product) => product.variantId))
  const initialSelection = Object.fromEntries(
    Object.entries(parseKitParam(kit)).filter(([variantId]) => knownVariants.has(variantId))
  )

  return (
    <ConfiguratorTemplate
      initialSelection={initialSelection}
      products={products}
      categories={categories}
      presets={presets}
      countryCode={countryCode}
    />
  )
}
