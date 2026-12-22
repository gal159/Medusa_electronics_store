/**
 * Vedlio (FR-15) testai su realiais katalogo duomenimis. Laukiami rezultatai
 * išvesti iš R4 ribos (≤ 80 % šaltinio srovės) ir juostų srovės metrui
 * (component-spec-data.ts, BTF-LIGHTING / WorldSemi duomenys), ne iš vedlio kodo.
 */
import { evaluateKit } from "../../engine"
import { resolveAnswers } from "../answers"
import { completeKit, EXTRA_TEXTS } from "../completeness"
import { makeLine, toSnapshot } from "../kit-lines"
import { PROJECTS, recommendKit, type Recommendation, type WizardAnswers } from ".."
import { applySuggestions } from "../repair"
import { buildCatalog, quantities } from "./catalog-fixture"

const catalog = buildCatalog()

function psuCurrentMa(result: Recommendation): number | null {
  const psu = result.items.find((entry) => entry.handle.startsWith("led-maitinimo-saltinis-"))
  if (!psu) {
    return null
  }
  const variant = catalog.get(psu.handle)!.variants.find((entry) => entry.variantId === psu.variantId)!
  return Number(variant.metadata!.rail_max_current_ma)
}

function led(answers: NonNullable<WizardAnswers["led"]>): WizardAnswers {
  return { projectId: "led-lighting", led: answers }
}

describe("recommendKit: projekto idėjos", () => {
  it.each(PROJECTS.filter((project) => project.id !== "custom").map((project) => project.id))(
    "„%s“ su visais „Nežinau“ duoda užsakomą rinkinį be klaidų",
    (projectId) => {
      const result = recommendKit({ projectId }, catalog)

      expect(result.status).toBe("complete")
      expect(result.report!.summary.errors).toBe(0)
      expect(result.report!.isOrderable).toBe(true)
      // Variklio ataskaita atitinka grąžintas eilutes (ne kokį nors tarpinį rinkinį)
      expect(result.report!.summary).toEqual(
        evaluateKit(
          toSnapshot(
            result.items.map((entry) => ({ ...entry, preference: 0 })),
            catalog
          )
        ).summary
      )
    }
  )

  it("termometrui telefone parenka valdiklį su Wi-Fi", () => {
    const result = recommendKit({ projectId: "phone-thermometer" }, catalog)
    const mcu = result.items.find((entry) => entry.role === "controller")!

    expect(catalog.get(mcu.handle)!.spec.mcu?.hasWifi).toBe(true)
  })

  it("oro stotelei parenka slėgį matuojantį BME280, ne DHT22", () => {
    const result = recommendKit({ projectId: "weather-station" }, catalog)

    expect(quantities(result.items)).toHaveProperty(["bme280-modulis-3v3"], 1)
    expect(quantities(result.items)).not.toHaveProperty(["dht22-am2302"])
  })

  it("DS18B20 rinkinyje yra rezistorių rinkinys pull-up rezistoriui", () => {
    const result = recommendKit({ projectId: "water-thermometer" }, catalog)

    expect(quantities(result.items)).toHaveProperty(["rezistoriu-rinkinys-600"], 1)
  })

  it("rinkinys pilnas: valdikliui prideda maketavimo plokštę ir laidus, nurodo kompiuterį", () => {
    const result = recommendKit({ projectId: "distance-meter" }, catalog)

    expect(quantities(result.items)).toMatchObject({ "breadboard-830": 1, "jumper-laidai-120": 1 })
    expect(result.extraRequirements).toContain(EXTRA_TEXTS.programming)
  })

  it("to, ką naudotojas jau turi, neprideda", () => {
    const result = recommendKit(
      { projectId: "water-thermometer", owned: ["breadboard", "jumper_wires", "usb_cable"] },
      catalog
    )

    expect(quantities(result.items)).not.toHaveProperty(["breadboard-830"])
    expect(quantities(result.items)).not.toHaveProperty(["jumper-laidai-120"])
    expect(quantities(result.items)).not.toHaveProperty(["micro-usb-kabelis-1m"])
    expect(result.status).toBe("complete")
  })

  it("rezultatas deterministinis", () => {
    const answers: WizardAnswers = { projectId: "custom", customNeeds: ["climate", "distance", "servo"] }

    expect(recommendKit(answers, catalog).items).toEqual(recommendKit(answers, catalog).items)
  })
})

describe("recommendKit: LED šaka", () => {
  // R4: šaltinis turi duoti ≥ 1,25 × apkrovą (apkrova ≤ 80 %)
  it.each([
    // [tankis, ilgis m, juostos srovė mA, mažiausias tinkamas 5 V variantas mA]
    ["30", 5, 6000, 8000],
    ["144", 1, 5000, 8000],
  ] as const)("%s LED/m × %i m (%i mA) gauna %i mA šaltinį", (density, lengthM, _loadMa, expectedMa) => {
    const result = recommendKit(led({ light: "effects", density, lengthM, control: "phone" }), catalog)

    expect(result.status).toBe("complete")
    expect(result.report!.summary.errors).toBe(0)
    expect(psuCurrentMa(result)).toBe(expectedMa)
  })

  it("144 LED/m × 5 m (25 A) – ne klaida, o sąžiningas „nėra pakankamai galingo šaltinio“", () => {
    // Didžiausias 5 V šaltinis kataloge – 10 A; 25 A apkrovai reikia ≥ 31,25 A.
    const result = recommendKit(led({ light: "effects", density: "144", lengthM: 5, control: "phone" }), catalog)

    expect(result.status).toBe("none")
    expect(result.items).toEqual([])
    expect(result.unmet[0].text).toMatch(/nėra pakankamai galingo maitinimo šaltinio/)
    expect(result.unmet[0].technical).toMatch(/^R4:/)
    expect(result.alternatives.map((entry) => entry.label)).toEqual(
      expect.arrayContaining(["Trumpesnė juosta: 2 m", "30 taškų metre, 5 m"])
    )
  })

  it("kiekviena pasiūlyta alternatyva pati duoda rinkinį be klaidų", () => {
    const result = recommendKit(led({ light: "effects", density: "144", lengthM: 5, control: "phone" }), catalog)

    expect(result.alternatives.length).toBeGreaterThan(0)
    for (const alternative of result.alternatives) {
      expect(recommendKit(alternative.answers, catalog).status).toBe("complete")
    }
  })

  it("R10: ilga WS2812B juosta (30 LED/m × 5 m) – rinkinys tinka, o „Ką dar reikės“ primena apie maitinimą keliose vietose", () => {
    const result = recommendKit(led({ light: "effects", density: "30", lengthM: 5, control: "phone" }), catalog)

    expect(result.status).toBe("complete")
    expect(result.report!.results.some((entry) => entry.ruleId === "R10" && entry.severity === "warning")).toBe(true)
    expect(result.extraRequirements).toContain(EXTRA_TEXTS.powerInjection)
  })

  it("R10 nekeičia juostos pasirinkimo: 60 LED/m × 3 m lieka 5 V WS2812B, ne 12 V WS2811", () => {
    const result = recommendKit(led({ light: "effects", density: "60", lengthM: 3, control: "phone" }), catalog)

    expect(quantities(result.items)).toHaveProperty(["ws2812b-juosta-1m"], 3)
    expect(result.extraRequirements).toContain(EXTRA_TEXTS.powerInjection)
  })

  it("2 m juostai (numatytoji) priminimo apie maitinimą keliose vietose nėra", () => {
    expect(recommendKit({ projectId: "led-lighting" }, catalog).extraRequirements).not.toContain(EXTRA_TEXTS.powerInjection)
  })

  it("„Nežinau“ visiems LED klausimams – numatytosios reikšmės ir jų paaiškinimai", () => {
    const result = recommendKit({ projectId: "led-lighting" }, catalog)

    expect(result.assumed.map((entry) => entry.question)).toEqual([
      "led_light",
      "led_density",
      "led_length",
      "led_control",
    ])
    expect(quantities(result.items)).toMatchObject({ "ws2812b-juosta-1m": 2, "sp110e-led-valdiklis": 1 })
  })

  it("vienos spalvos šviesa + 144 LED/m → COB juosta su reguliatoriumi ir paaiškinimu", () => {
    const result = recommendKit(led({ light: "single_color", density: "144", lengthM: 2, control: "phone" }), catalog)

    expect(result.items.find((entry) => entry.role === "led_strip")!.handle).toMatch(/^cob-juosta-/)
    expect(quantities(result.items)).toHaveProperty(["led-dimeris-vienos-spalvos"], 1)
    expect(result.assumed.map((entry) => entry.question)).toEqual(["led_density", "led_control"])
  })

  it("šviesai su jutikliu juostą valdo valdiklis, ne SP110E", () => {
    const result = recommendKit({ projectId: "motion-light", led: { control: "phone" } }, catalog)

    expect(result.items.some((entry) => entry.role === "controller")).toBe(true)
    expect(quantities(result.items)).not.toHaveProperty(["sp110e-led-valdiklis"])
  })

  it("nėra prekės pasirinktam tankiui → paaiškinimas, ne klaida", () => {
    const without144 = buildCatalog({ without: ["ws2812b-juosta-144-led-m"] })
    const result = recommendKit(led({ light: "effects", density: "144", lengthM: 1, control: "phone" }), without144)

    expect(result.status).toBe("none")
    expect(result.unmet[0].text).toBe("Parduotuvėje šiuo metu nėra tinkamos prekės: šviesos juosta.")
  })
})

describe("recommendKit: kitas projektas", () => {
  it("be pasirinktų veiksmų – prašo pasirinkti", () => {
    const result = recommendKit({ projectId: "custom", customNeeds: [], output: "none" }, catalog)

    expect(result.status).toBe("none")
    expect(result.unmet[0].text).toMatch(/Pasirinkite bent vieną veiksmą/)
  })

  it("neįgyvendinamas poreikis → dalinis rinkinys be jo ir paaiškinimas", () => {
    const withoutHcSr04 = buildCatalog({ without: ["hc-sr04"] })
    const result = recommendKit({ projectId: "custom", customNeeds: ["climate", "distance"] }, withoutHcSr04)

    expect(result.status).toBe("partial")
    expect(result.report!.summary.errors).toBe(0)
    expect(result.unmet[0].text).toMatch(/^„Matuoti atstumą“ į šį rinkinį neįtraukta\./)
  })

  it("Uno + 3,3 V BME280: R3 pasiūlytas lygių keitiklis pridedamas automatiškai", () => {
    const req = resolveAnswers({ projectId: "custom", customNeeds: ["climate"], output: "none" })
    const base = [makeLine(catalog, "arduino-uno-r3", "controller")!, makeLine(catalog, "bme280-modulis-3v3", "sensor_or_actuator")!]
    const report = evaluateKit(toSnapshot(base, catalog))
    expect(report.results.some((entry) => entry.ruleId === "R3" && entry.severity === "error")).toBe(true)

    const repaired = applySuggestions(base, report, catalog, req.owned)

    expect(repaired.changed).toBe(true)
    const shifter = repaired.lines.find((line) => line.addedByRule === "R3")!
    expect(shifter.handle).toMatch(/^lygiu-keitiklis-/)
    expect(evaluateKit(toSnapshot(repaired.lines, catalog)).results.filter((entry) => entry.ruleId === "R3" && entry.severity === "error")).toEqual([])
  })
})

describe("completeKit: maitinimas pagal valdiklio įtampos intervalą", () => {
  const withMcu = (handle: string, placement: WizardAnswers["placement"]) =>
    completeKit(
      [makeLine(catalog, handle, "controller")!],
      resolveAnswers({ projectId: "custom", customNeeds: ["climate"], placement }),
      catalog
    )

  it("Uno + elektros lizdas → 9 V adapteris (Uno 7–12 V)", () => {
    expect(quantities(withMcu("arduino-uno-r3", "wall_socket").lines)).toHaveProperty(["maitinimo-adapteris-9v-1a"], 1)
  })

  it("ESP32 + elektros lizdas → USB įkroviklis kaip papildomas reikalavimas (ESP32 DevKit 5 V)", () => {
    const completion = withMcu("esp32-devkit-v1", "wall_socket")

    expect(quantities(completion.lines)).not.toHaveProperty(["maitinimo-adapteris-9v-1a"])
    expect(completion.extras).toContain(EXTRA_TEXTS.usbCharger)
  })

  it("Pico + baterija → 18650 laikiklis (3,7 V patenka į 1,8–5,5 V), akumuliatorius – papildomai", () => {
    const completion = withMcu("raspberry-pi-pico", "battery")

    expect(quantities(completion.lines)).toHaveProperty(["18650-laikiklis-tp4056"], 1)
    expect(completion.extras).toContain(EXTRA_TEXTS.batteryCell)
  })

  it("ESP32 + baterija → laikiklio neprideda (3,7 V < 5 V), siūlo išorinę USB bateriją", () => {
    const completion = withMcu("esp32-devkit-v1", "battery")

    expect(quantities(completion.lines)).not.toHaveProperty(["18650-laikiklis-tp4056"])
    expect(completion.extras).toContain(EXTRA_TEXTS.powerBank)
  })
})
