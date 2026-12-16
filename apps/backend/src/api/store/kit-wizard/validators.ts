import { z } from "@medusajs/framework/zod"
import {
  LED_CONTROLS,
  LED_DENSITIES,
  LED_LENGTH_MAX_M,
  LED_LENGTH_MIN_M,
  LED_LIGHTS,
  NEED_IDS,
  OUTPUT_CHOICES,
  OWNED_ITEMS,
  PLACEMENT_CHOICES,
  PROJECT_IDS,
} from "../../../modules/compatibility/recommender"

/**
 * Vedlio atsakymai. Leidžiamos reikšmės imamos iš vedlio tipų, todėl schema
 * ir algoritmas negali išsiskirti. Nepateiktas laukas = „Nežinau“.
 */
export const RecommendKitSchema = z.object({
  projectId: z.enum(PROJECT_IDS),
  customNeeds: z.array(z.enum(NEED_IDS)).max(NEED_IDS.length).optional(),
  output: z.enum(OUTPUT_CHOICES).optional(),
  placement: z.enum(PLACEMENT_CHOICES).optional(),
  led: z
    .object({
      light: z.enum(LED_LIGHTS).optional(),
      density: z.enum(LED_DENSITIES).optional(),
      lengthM: z.number().int().min(LED_LENGTH_MIN_M).max(LED_LENGTH_MAX_M).nullable().optional(),
      control: z.enum(LED_CONTROLS).optional(),
    })
    .optional(),
  owned: z.array(z.enum(OWNED_ITEMS)).max(OWNED_ITEMS.length).optional(),
})

export type RecommendKitBody = z.infer<typeof RecommendKitSchema>
