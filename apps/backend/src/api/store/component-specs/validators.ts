import { z } from "@medusajs/framework/zod"

/** GET /store/component-specs?product_id= : vieno produkto specifikacija. */
export const StoreComponentSpecQuerySchema = z.object({
  product_id: z.string().min(1),
})

export type StoreComponentSpecQuery = z.infer<typeof StoreComponentSpecQuerySchema>
