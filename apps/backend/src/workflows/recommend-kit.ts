import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  recommendKit,
  type Catalog,
  type CatalogProduct,
  type WizardAnswers,
} from "../modules/compatibility/recommender"
import { loadRecommenderCatalog } from "../modules/compatibility/recommender-catalog"

export type RecommendKitWorkflowInput = {
  answers: WizardAnswers
}

/** Skaito DB: publikuoti produktai su specifikacijomis ir variantais. */
export const loadRecommenderCatalogStep = createStep(
  "load-recommender-catalog",
  async (_input: RecommendKitWorkflowInput, { container }) => {
    const catalog = await loadRecommenderCatalog(container)
    // Workflow žingsnių rezultatai turi būti serializuojami, todėl Map → masyvas
    return new StepResponse([...catalog.values()])
  }
)

/** Grynas žingsnis: vedlys + variklis, jokių DB skaitymų. */
export const recommendKitStep = createStep(
  "recommend-kit",
  async (input: { answers: WizardAnswers; products: CatalogProduct[] }) => {
    const catalog: Catalog = new Map(input.products.map((product) => [product.handle, product]))
    return new StepResponse(recommendKit(input.answers, catalog))
  }
)

/**
 * Rinkinio vedlys (FR-15): atsakymai → pilnas rinkinys, patikrintas tuo pačiu
 * varikliu kaip konfigūratorius. Nieko neišsaugo; rinkinį į krepšelį deda
 * įprastas kelias (POST /store/kits → add-to-cart), kuris dar kartą tikrina.
 */
export const recommendKitWorkflow = createWorkflow("recommend-kit", (input: RecommendKitWorkflowInput) => {
  const products = loadRecommenderCatalogStep(input)
  const recommendation = recommendKitStep({ answers: input.answers, products })
  return new WorkflowResponse(recommendation)
})
