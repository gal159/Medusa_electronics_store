/**
 * LED maitinimo šaltinių variantai: srovė (A), vardinė galia pagal gamintojo
 * ženklinimą (W, jei nurodyta) ir orientacinė kaina EUR (keičiama admin'e).
 * 24 V eilutė pagal tiekėjo modelių eilę 24V1A25W … 24V20A480W.
 *
 * Atskirame faile (ne seed skripte), kad tuos pačius variantus naudotų ir
 * vedlio (recommender) vienetų testai be Medusa priklausomybių.
 */
export type PsuVariant = { currentA: number; powerW?: number; priceEur: number }

export const PSU_VARIANTS: Record<5 | 12 | 24, PsuVariant[]> = {
  5: [
    { currentA: 2, priceEur: 6.9 },
    { currentA: 5, priceEur: 9.9 },
    { currentA: 6, priceEur: 10.9 },
    { currentA: 8, priceEur: 12.9 },
    { currentA: 10, priceEur: 14.9 },
  ],
  12: [
    { currentA: 2, priceEur: 7.9 },
    { currentA: 5, priceEur: 10.9 },
    { currentA: 6, priceEur: 11.9 },
    { currentA: 8, priceEur: 13.9 },
    { currentA: 10, priceEur: 15.9 },
  ],
  24: [
    { currentA: 1, powerW: 25, priceEur: 6.9 },
    { currentA: 2, powerW: 48, priceEur: 8.9 },
    { currentA: 3, powerW: 72, priceEur: 10.9 },
    { currentA: 5, powerW: 120, priceEur: 12.9 },
    { currentA: 6.2, powerW: 150, priceEur: 14.9 },
    { currentA: 10, powerW: 240, priceEur: 19.9 },
    { currentA: 12.5, powerW: 300, priceEur: 23.9 },
    { currentA: 15, powerW: 350, priceEur: 27.9 },
    { currentA: 20, powerW: 480, priceEur: 34.9 },
  ],
}
