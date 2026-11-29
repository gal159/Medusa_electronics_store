import { COMPONENT_SPECS } from "../../../lib/component-spec-data"
import { toComponentSpecInput } from "../../../scripts/seed-component-specs"
import type { ComponentSpec } from "../component-spec"
import { formToPayload, parseI2cAddresses, parseNumber, specToForm, type SpecForm } from "../component-spec-form"

/** Katalogo specifikacija tokia, kokią admin'as gauna iš `GET /admin/component-specs`. */
const catalogSpec = (handle: string): ComponentSpec => {
  const input = toComponentSpecInput(COMPONENT_SPECS[handle])
  return {
    id: `cspec_${handle}`,
    ...input,
    datasheet_note: input.datasheet_note ?? null,
    notes: input.notes ?? null,
  } as ComponentSpec
}

const payloadOf = (form: SpecForm) => {
  const result = formToPayload(form)
  if ("errors" in result) {
    throw new Error(`Netikėtos klaidos: ${JSON.stringify(result.errors)}`)
  }
  return result.payload
}

const errorsOf = (form: SpecForm) => {
  const result = formToPayload(form)
  return "errors" in result ? result.errors : {}
}

describe("Specifikacijos forma (admin)", () => {
  // Atidarius ir išsaugojus be pakeitimų neturi dingti nė viena vertė
  // (plg. 2026-11-15 klaidą, kai dalinis atnaujinimas ištrynė datasheet_url).
  it.each(Object.keys(COMPONENT_SPECS))("„%s“: forma → API kūnas be pakeitimų grąžina tas pačias vertes", (handle) => {
    const { id: _id, ...expected } = catalogSpec(handle)
    expect(payloadOf(specToForm(catalogSpec(handle)))).toEqual(expected)
  })

  it("išvalytas srovės laukas siunčiamas kaip null („nenurodyta“), ne 0", () => {
    const form = { ...specToForm(catalogSpec("hc-sr04")), current_max_ma: "" }
    expect(payloadOf(form).current_max_ma).toBeNull()
  })

  it("priima kablelį: „3,3“ → 3.3 V", () => {
    const form = { ...specToForm(catalogSpec("bme280-modulis-3v3")), logic_voltage_v: "3,3" }
    expect(payloadOf(form).logic_voltage_v).toBe(3.3)
  })

  it("klaida prie lauko, kai maks. įtampa mažesnė už min.", () => {
    const form = { ...specToForm(catalogSpec("hc-sr04")), supply_voltage_min_v: "5", supply_voltage_max_v: "3.3" }
    expect(errorsOf(form)).toEqual({ supply_voltage_max_v: "Maksimali įtampa turi būti ≥ minimalios" })
  })

  it("I2C adresas už 7 bitų ribos (0x80) – klaida prie sąsajos", () => {
    const form = specToForm(catalogSpec("bme280-modulis-3v3"))
    form.interfaces[0] = { ...form.interfaces[0], i2c_addresses: "0x76, 0x80" }
    expect(errorsOf(form)).toEqual({
      "interfaces.0.i2c_addresses": "Netinkamas I2C adresas „0x80“ (leidžiama 0x00–0x7F)",
    })
  })

  it("MCU galimybės pašalinamos, kai kategorija pakeičiama iš plokštės", () => {
    const form: SpecForm = { ...specToForm(catalogSpec("esp32-devkit-v1")), category: "sensor" }
    expect(payloadOf(form).mcu).toBeNull()
  })

  it("plokštei be privalomų MCU laukų – klaidos prie jų", () => {
    const form = specToForm(catalogSpec("arduino-uno-r3"))
    form.mcu = { ...form.mcu, digital_pins: "", io_voltage_v: "abc" }
    expect(errorsOf(form)).toEqual({
      "mcu.digital_pins": "Privalomas laukas",
      "mcu.io_voltage_v": "Įveskite skaičių",
    })
  })

  it("dimerio išėjimo srovės riba keičiama per formą (8 000 → 6 000 mA)", () => {
    const form = specToForm(catalogSpec("led-dimeris-vienos-spalvos"))
    form.led = { ...form.led, outputCurrentMaxMa: "6000" }
    expect(payloadOf(form).attributes).toEqual({ supportedProtocols: ["single_color"], outputCurrentMaxMa: 6000 })
  })
})

describe("Laukų analizė", () => {
  it.each([
    ["", {}, { value: null }],
    ["", { required: true }, { error: "Privalomas laukas" }],
    ["2.5", { integer: true }, { error: "Turi būti sveikasis skaičius" }],
    ["0", { positive: true }, { error: "Turi būti didesnis už 0" }],
    ["-1", { min: 0 }, { error: "Turi būti ne mažesnis už 0" }],
  ])("parseNumber(%j, %j)", (text, rule, expected) => {
    expect(parseNumber(text, rule)).toEqual(expected)
  })

  it("I2C adresai: šešioliktainiai ir dešimtainiai, skirtukai – kablelis ar tarpas", () => {
    expect(parseI2cAddresses("0x76, 0x77")).toEqual({ value: [0x76, 0x77] })
    expect(parseI2cAddresses("60 61")).toEqual({ value: [0x3c, 0x3d] })
    expect(parseI2cAddresses("  ")).toEqual({ value: null })
    expect(parseI2cAddresses("0x3G")).toHaveProperty("error")
  })
})
