import { Metadata } from "next"
import { notFound } from "next/navigation"

import { listConfiguratorData } from "@lib/data/configurator"
import { getKitWizard } from "@lib/data/kit-wizard"
import { getRegion } from "@lib/data/regions"
import WizardTemplate from "@modules/configurator/templates/wizard"

export const metadata: Metadata = {
  title: "Rinkinio vedlys",
  description:
    "Atsakykite į kelis klausimus ir gaukite pilną, suderinamumo patikrą praėjusį elektronikos rinkinį savo projektui.",
}

export default async function WizardPage(props: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await props.params
  const region = await getRegion(countryCode)

  if (!region) {
    notFound()
  }

  // Katalogas reikalingas rezultato kainoms ir nuotraukoms (pagal varianto id)
  const [wizard, { products }] = await Promise.all([getKitWizard(), listConfiguratorData(countryCode)])

  return <WizardTemplate wizard={wizard} products={products} countryCode={countryCode} />
}
