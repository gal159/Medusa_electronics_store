/**
 * NFR-10: vedlio tekstai nenusimanančiam naudotojui – be techninių terminų.
 * Techniniai pranešimai lieka tik ataskaitos „Techninė patikra“ dalyje.
 */
import { PROJECTS, NEED_OPTIONS, recommendKit } from ".."
import { EXTRA_TEXTS } from "../completeness"
import { ITEM_REASONS } from "../needs"
import { buildCatalog } from "./catalog-fixture"

// Didžiosios/mažosios raidės svarbios: „mA“ yra vienetas, o „maža“ – ne.
const JARGON = /\b(I2C|I²C|SPI|UART|GPIO|ADC|mA|PWM|[Pp]ull-up|1-Wire|R[1-9])\b|[Ll]oginis|[Ll]oginio/

const catalog = buildCatalog()
const assumptionTexts = [
  ...PROJECTS.map((project) => recommendKit({ projectId: project.id, customNeeds: ["climate"] }, catalog)),
  recommendKit({ projectId: "led-lighting", led: { light: "single_color", density: "144", control: "code" } }, catalog),
  recommendKit({ projectId: "led-lighting", led: { light: "rgb", density: "cob", control: "dimmer" } }, catalog),
].flatMap((result) => result.assumed.map((entry) => entry.text))

describe("vedlio tekstai be žargono", () => {
  it.each([
    ["projektų aprašymai", PROJECTS.flatMap((project) => [project.title, project.description])],
    ["veiksmų sąrašas", NEED_OPTIONS.map((option) => option.label)],
    ["„kam to reikia“", Object.values(ITEM_REASONS)],
    ["„Ką dar reikės“", Object.values(EXTRA_TEXTS)],
    ["numatytųjų reikšmių paaiškinimai", assumptionTexts],
  ])("%s", (_label, texts) => {
    expect(texts.length).toBeGreaterThan(0)
    expect(texts.filter((text) => JARGON.test(text))).toEqual([])
  })
})
