import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { recommendKitWorkflow } from "../../../../workflows/recommend-kit"
import type { RecommendKitBody } from "../validators"

/**
 * POST /store/kit-wizard/recommend
 * Įvestis: vedlio atsakymai. Išvestis: siūlomas rinkinys (variantai, kiekiai,
 * „kam to reikia“), variklio ataskaita, už naudotoją priimti sprendimai,
 * papildomi reikalavimai arba paaiškinimas, kodėl rinkinio sudaryti nepavyko.
 */
export async function POST(req: MedusaRequest<RecommendKitBody>, res: MedusaResponse) {
  const { result } = await recommendKitWorkflow(req.scope).run({
    input: { answers: req.validatedBody },
  })

  res.json({ recommendation: result })
}
