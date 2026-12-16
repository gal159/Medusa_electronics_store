import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { StoreComponentSpecQuery } from "./validators"

/**
 * Laukai, rodomi pirkėjui (FR-2). Sąrašas aiškus, o ne `*`: vieša sutartis
 * nesikeičia, jei modulyje atsiranda vidinių laukų, ir negrąžinami
 * techniniai laukai (created_at ir pan.).
 */
export const STORE_SPEC_FIELDS = [
  "category",
  "supply_voltage_min_v",
  "supply_voltage_max_v",
  "logic_voltage_v",
  "input_high_min_v",
  "is_five_volt_tolerant",
  "current_typ_ma",
  "current_max_ma",
  "datasheet_url",
  "datasheet_note",
  "notes",
  "attributes",
  "interfaces.type",
  "interfaces.pin_count",
  "interfaces.i2c_addresses",
  "interfaces.i2c_address_selectable",
  "power_rails.label",
  "power_rails.voltage_v",
  "power_rails.max_current_ma",
  "mcu.*",
]

/**
 * GET /store/component-specs?product_id= : produkto techninė specifikacija
 * storefront'o produkto puslapiui. Specifikacija pasiekiama per module link'ą
 * product -> component_spec, todėl Product modelis nekeičiamas. Produktas be
 * specifikacijos (ar nežinomas) grąžina `component_spec: null`, ne klaidą.
 */
export async function GET(
  req: MedusaRequest<unknown, StoreComponentSpecQuery>,
  res: MedusaResponse
) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)

  const { data: products } = await query.graph({
    entity: "product",
    fields: STORE_SPEC_FIELDS.map((field) => `component_spec.${field}`),
    filters: { id: req.validatedQuery.product_id },
  })

  // Link'o laukas (component_spec) į sugeneruotus Query tipus patenka tik po build.
  const spec =
    (products[0] as { component_spec?: Record<string, unknown> | null } | undefined)
      ?.component_spec ?? null

  res.json({ component_spec: spec })
}
