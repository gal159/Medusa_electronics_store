/**
 * R10 testai su realiomis katalogo juostomis. Riba – Adafruit NeoPixel
 * Überguide „Distributing Power“: joks taškas toliau kaip 1 m nuo maitinimo
 * jungties, todėl viena jungtis aptarnauja 2 m, o įspėjama nuo > 2 m.
 */
import { feedPointsNeeded, r10PowerInjection } from "../rules/r10-power-injection"
import { item, kit } from "./kit-fixtures"

describe("R10 maitinimo įvedimas ilgoje juostoje", () => {
  it("WS2812B 60 LED/m × 2 m (riba): be įspėjimo – užtenka maitinti abiejuose galuose", () => {
    expect(r10PowerInjection.evaluate(kit(item("sp110e-led-valdiklis"), item("ws2812b-juosta-1m", 2)))).toEqual([])
  })

  it("WS2812B 60 LED/m × 3 m: įspėjimas, maitinimas bent 2 vietose", () => {
    const results = r10PowerInjection.evaluate(kit(item("sp110e-led-valdiklis"), item("ws2812b-juosta-1m", 3)))

    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({
      ruleId: "R10",
      severity: "warning",
      involvedItemIds: ["item_ws2812b-juosta-1m"],
    })
    expect(results[0].message).toContain("bent 2 vietose")
    expect(results[0].source).toContain("adafruit-neopixel-uberguide")
  })

  it("WS2812B 144 LED/m × 5 m: įspėjimas, bent 3 vietos (power injection), ne klaida", () => {
    const [result] = r10PowerInjection.evaluate(kit(item("ws2812b-juosta-144-led-m", 5)))

    expect(result.severity).toBe("warning")
    expect(result.message).toContain("5 m")
    expect(result.message).toContain("bent 3 vietose")
  })

  it("riba priklauso nuo ilgio, ne nuo tankio: 30 LED/m × 5 m irgi įspėjama", () => {
    expect(r10PowerInjection.evaluate(kit(item("ws2812b-juosta-30-led-m", 5)))).toHaveLength(1)
  })

  it("12 V ir 24 V juostos netikrinamos (šaltinis tik 5 V WS2812B)", () => {
    expect(
      r10PowerInjection.evaluate(kit(item("ws2811-juosta-12v", 10), item("cob-juosta-12v", 10), item("cob-juosta-24v", 10)))
    ).toEqual([])
  })

  it("kiekviena juostos eilutė vertinama atskirai", () => {
    const results = r10PowerInjection.evaluate(kit(item("ws2812b-juosta-1m", 2), item("ws2812b-juosta-30-led-m", 4)))

    expect(results.map((result) => result.involvedItemIds)).toEqual([["item_ws2812b-juosta-30-led-m"]])
  })

  it("maitinimo vietų skaičius: kas 2 m", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 20].map(feedPointsNeeded)).toEqual([1, 1, 2, 2, 3, 3, 4, 10])
  })
})
