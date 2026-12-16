"use client"

import Back from "@modules/common/icons/back"
import FastDelivery from "@modules/common/icons/fast-delivery"
import Refresh from "@modules/common/icons/refresh"

import TechnicalSpec from "@modules/products/components/technical-spec"
import type { StoreComponentSpec } from "@modules/products/components/technical-spec/types"
import Accordion from "./accordion"
import { HttpTypes } from "@medusajs/types"

type ProductTabsProps = {
  product: HttpTypes.StoreProduct
  componentSpec?: StoreComponentSpec | null
}

const TECHNICAL_SPEC_TAB = "Techninė specifikacija"

const ProductTabs = ({ product, componentSpec = null }: ProductTabsProps) => {
  const tabs = [
    {
      label: TECHNICAL_SPEC_TAB,
      component: <TechnicalSpec spec={componentSpec} />,
    },
    {
      label: "Prekės informacija",
      component: <ProductInfoTab product={product} />,
    },
    {
      label: "Pristatymas ir grąžinimas",
      component: <ShippingInfoTab />,
    },
  ]

  return (
    <div className="w-full">
      <Accordion type="multiple" defaultValue={[TECHNICAL_SPEC_TAB]}>
        {tabs.map((tab, i) => (
          <Accordion.Item
            key={i}
            title={tab.label}
            headingSize="medium"
            value={tab.label}
          >
            {tab.component}
          </Accordion.Item>
        ))}
      </Accordion>
    </div>
  )
}

const ProductInfoTab = ({ product }: { product: HttpTypes.StoreProduct }) => {
  return (
    <div className="text-small-regular py-8">
      <div className="grid grid-cols-2 gap-x-8">
        <div className="flex flex-col gap-y-4">
          <div>
            <span className="font-semibold">Medžiaga</span>
            <p>{product.material ? product.material : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Kilmės šalis</span>
            <p>{product.origin_country ? product.origin_country : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Tipas</span>
            <p>{product.type ? product.type.value : "-"}</p>
          </div>
        </div>
        <div className="flex flex-col gap-y-4">
          <div>
            <span className="font-semibold">Svoris</span>
            <p>{product.weight ? `${product.weight} g` : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Matmenys</span>
            <p>
              {product.length && product.width && product.height
                ? `${product.length}L x ${product.width}W x ${product.height}H`
                : "-"}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

const ShippingInfoTab = () => {
  return (
    <div className="text-small-regular py-8">
      <div className="grid grid-cols-1 gap-y-8">
        <div className="flex items-start gap-x-2">
          <FastDelivery />
          <div>
            <span className="font-semibold">Greitas pristatymas</span>
            <p className="max-w-sm">
              Siunta Lietuvoje pristatoma per 1–3 darbo dienas arba ją galite atsiimti Vilniaus sandėlyje.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-x-2">
          <Refresh />
          <div>
            <span className="font-semibold">Patikrintas suderinamumas</span>
            <p className="max-w-sm">
              Komponentą įtraukę į rinkinį konfigūratoriuje, iš karto matysite, ar jis suderinamas su jūsų mikrovaldikliu.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-x-2">
          <Back />
          <div>
            <span className="font-semibold">Grąžinimas</span>
            <p className="max-w-sm">
              Nepanaudotą prekę galite grąžinti per 14 dienų nuo gavimo.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductTabs
