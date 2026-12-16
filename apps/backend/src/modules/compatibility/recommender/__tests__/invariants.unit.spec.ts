/**
 * Pilnas LED atsakymų perrinkimas: bet kuriam deriniui vedlys arba grąžina
 * rinkinį be klaidų, arba sąžiningai paaiškina, kodėl jo nėra. Tai vedlio
 * pagrindinė savybė: jis niekada nesiūlo neužsakomo rinkinio.
 */
import { LED_CONTROLS, LED_DENSITIES, LED_LIGHTS, recommendKit, type WizardAnswers } from ".."
import { FALLBACK_REASON } from "../needs"
import { buildCatalog } from "./catalog-fixture"

const catalog = buildCatalog()
const LENGTHS_M = [1, 2, 3, 5, 8, 10]

const combos: WizardAnswers[] = []
for (const light of LED_LIGHTS) {
  for (const density of LED_DENSITIES) {
    for (const lengthM of LENGTHS_M) {
      for (const control of LED_CONTROLS) {
        combos.push({ projectId: "led-lighting", led: { light, density, lengthM, control } })
      }
    }
  }
}

describe("vedlio invariantai (visi LED atsakymų deriniai)", () => {
  const results = combos.map((answers) => ({ answers, result: recommendKit(answers, catalog) }))

  it(`patikrinta ${combos.length} derinių`, () => {
    expect(results).toHaveLength(LED_LIGHTS.length * LED_DENSITIES.length * LENGTHS_M.length * LED_CONTROLS.length)
  })

  it("kiekvienas grąžintas rinkinys be klaidų ir užsakomas", () => {
    for (const { result } of results.filter(({ result }) => result.status !== "none")) {
      expect(result.report!.summary.errors).toBe(0)
      expect(result.report!.isOrderable).toBe(true)
    }
  })

  it("kai rinkinio nėra – yra paaiškinimas paprasta kalba", () => {
    for (const { result } of results.filter(({ result }) => result.status === "none")) {
      expect(result.items).toEqual([])
      expect(result.unmet.length).toBeGreaterThan(0)
      expect(result.unmet[0].text.length).toBeGreaterThan(0)
    }
  })

  it("kiekviena prekė turi „kam to reikia“ paaiškinimą", () => {
    for (const { result } of results) {
      for (const entry of result.items) {
        expect({ handle: entry.handle, reason: entry.reason }).not.toEqual({ handle: entry.handle, reason: FALLBACK_REASON })
      }
    }
  })
})
