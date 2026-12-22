import type { CompatibilityRule, KitItemSnapshot, KitSnapshot, RuleResult } from "../types"

/**
 * R10. Maitinimo įvedimas ilgoje juostoje (power injection).
 *
 * Srovė į tolimus juostos taškus teka plonais variniais takeliais, todėl ten
 * įtampa krinta. Mėlynam ir žaliam LED reikia didesnės įtampos nei raudonam,
 * todėl tolimi taškai pirmiausia praranda šias spalvas: balta tampa gelsva ar
 * rusva, ryškumas mažėja. Tai sprendžiama maitinimą jungiant keliose vietose.
 *
 * Riba: Adafruit NeoPixel Überguide, skyrius „Distributing Power“ (perskaityta
 * 2026-12-21): „aim for 1 meter or less distance from any pixel to a power
 * connection“. Todėl viena maitinimo vieta aptarnauja iki 2 m atkarpą (po 1 m
 * į abi puses), o atkarpą iki 2 m dar galima pamaitinti iš abiejų galų.
 *
 * Taikoma tik WS2812B (5 V, NeoPixel tipo) juostoms: šaltinis kalba apie jas.
 * 12 V / 24 V juostoms (WS2811, COB) srovė mažesnė ir kritimas mažesnis, bet
 * gamintojo intervalo neradome. TODO(datasheet): 12 V / 24 V intervalas.
 *
 * Tik įspėjimas: juosta veiks, tik nevienodai švies. Bendros srovės power
 * injection nesumažina, šaltinio pakankamumą tikrina R4.
 */
const SOURCE_URL = "https://learn.adafruit.com/adafruit-neopixel-uberguide/powering-neopixels"

/** Didžiausias atstumas nuo bet kurio šviesos taško iki maitinimo jungties (Adafruit). */
export const MAX_DISTANCE_TO_FEED_M = 1

/** Ilgiausia atkarpa, kurią aptarnauja viena maitinimo vieta (po 1 m į abi puses). */
export const SEGMENT_PER_FEED_M = 2 * MAX_DISTANCE_TO_FEED_M

/** Kiek mažiausiai maitinimo vietų reikia `lengthM` ilgio juostai. */
export function feedPointsNeeded(lengthM: number): number {
  return Math.ceil(lengthM / SEGMENT_PER_FEED_M)
}

function isWs2812bStrip(item: KitItemSnapshot): boolean {
  // perMeter: kiekis yra metrai; kitaip ilgio nežinome
  return item.spec.attributes?.ledProtocol === "ws2812b" && item.spec.attributes.perMeter === true
}

export const r10PowerInjection: CompatibilityRule = {
  id: "R10",
  name: "Maitinimo įvedimas ilgoje juostoje",
  description:
    "Ilgesnei nei 2 m WS2812B juostai maitinimą reikia jungti keliose vietose, kad joks taškas nebūtų toliau kaip 1 m nuo jungties.",

  evaluate(kit: KitSnapshot): RuleResult[] {
    const results: RuleResult[] = []

    // Kiekviena juostos eilutė laikoma viena ištisine juosta
    for (const strip of kit.items.filter(isWs2812bStrip)) {
      const lengthM = strip.quantity
      if (lengthM <= SEGMENT_PER_FEED_M) {
        continue
      }
      const feeds = feedPointsNeeded(lengthM)

      results.push({
        ruleId: this.id,
        severity: "warning",
        message: `„${strip.spec.title}“ ${lengthM} m: maitinimą reikia jungti bent ${feeds} vietose.`,
        explanation:
          "Ilgoje juostoje įtampa link galo krinta, todėl tolimi taškai šviečia blankiau, o balta spalva tampa gelsva ar rusva. " +
          `Kad spalvos būtų vienodos, joks taškas neturi būti toliau kaip ${MAX_DISTANCE_TO_FEED_M} m nuo maitinimo jungties. ` +
          "Papildomi laidai bendros srovės nesumažina: maitinimo šaltinis vis tiek turi būti pakankamas visai juostai.",
        involvedItemIds: [strip.itemId],
        suggestion: {
          text: `Padalinkite juostą į ${feeds} atkarpas iki ${SEGMENT_PER_FEED_M} m ir kiekvienos viduryje prijunkite maitinimo laidus (+5 V ir GND) tiesiai nuo šaltinio.`,
        },
        source: SOURCE_URL,
      })
    }

    return results
  },
}
