import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { NEED_OPTIONS, PROJECTS } from "../../../modules/compatibility/recommender"

/**
 * GET /store/kit-wizard: vedlio klausimų duomenys (projektų idėjos ir
 * „Kito projekto“ veiksmai). Vienas šaltinis backend'e, kad storefront'as
 * nerodytų idėjų, kurių vedlys nepažįsta.
 */
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({ projects: PROJECTS, need_options: NEED_OPTIONS })
}
