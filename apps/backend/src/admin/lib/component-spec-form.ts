import {
  formatHex,
  type ComponentAttributes,
  type ComponentSpec,
  type ComponentSpecPayload,
  type InterfaceType,
  type LedProtocol,
  type SpecCategory,
} from "./component-spec"

/**
 * Specifikacijos formos būsena ir jos konvertavimas į API kūną.
 *
 * Skaičiai formoje laikomi tekstu: tuščias laukas reiškia `null` („nežinoma“ /
 * „netaikoma“), o ne 0. Taip administratorius gali palikti vertę neužpildytą,
 * jei datasheet jos nenurodo, ir taisyklės ją praleis, o ne skaičiuos su nuliu.
 * Patikra čia dubliuoja serverio Zod schemą tik tam, kad klaida būtų parodyta
 * prie konkretaus lauko; galutinė validacija lieka serveryje.
 */

export const SCALAR_NUMBER_FIELDS = [
  "supply_voltage_min_v",
  "supply_voltage_max_v",
  "logic_voltage_v",
  "input_high_min_v",
  "current_typ_ma",
  "current_max_ma",
] as const
export type ScalarNumberField = (typeof SCALAR_NUMBER_FIELDS)[number]

export const MCU_INTEGER_FIELDS = [
  "digital_pins",
  "analog_inputs",
  "pwm_pins",
  "i2c_buses",
  "spi_buses",
  "uarts",
] as const
type McuIntegerField = (typeof MCU_INTEGER_FIELDS)[number]

export type InterfaceForm = {
  type: InterfaceType
  pin_count: string
  /** Adresai tekstu, pvz., „0x76, 0x77“. */
  i2c_addresses: string
  i2c_address_selectable: boolean
}

export type PowerRailForm = {
  label: string
  voltage_v: string
  max_current_ma: string
}

export type McuForm = Record<McuIntegerField, string> & {
  analog_inputs_usable_with_wifi: string
  io_voltage_v: string
  has_wifi: boolean
  is_five_volt_tolerant: boolean
}

export type LedForm = {
  ledProtocol: LedProtocol | ""
  perMeter: boolean
  supportedProtocols: LedProtocol[]
  outputCurrentMaxMa: string
}

export type SpecForm = Record<ScalarNumberField, string> & {
  category: SpecCategory
  is_five_volt_tolerant: boolean
  datasheet_url: string
  datasheet_note: string
  notes: string
  interfaces: InterfaceForm[]
  power_rails: PowerRailForm[]
  mcu: McuForm
  led: LedForm
}

/** Klaidos pagal lauko kelią, pvz., `supply_voltage_max_v`, `interfaces.0.i2c_addresses`. */
export type FormErrors = Record<string, string>

const toText = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value))

export const emptyInterface = (): InterfaceForm => ({
  type: "digital_io",
  pin_count: "1",
  i2c_addresses: "",
  i2c_address_selectable: false,
})

export const emptyPowerRail = (): PowerRailForm => ({ label: "", voltage_v: "", max_current_ma: "" })

const emptyMcu = (): McuForm => ({
  digital_pins: "",
  analog_inputs: "",
  analog_inputs_usable_with_wifi: "",
  pwm_pins: "",
  i2c_buses: "",
  spi_buses: "",
  uarts: "",
  io_voltage_v: "",
  has_wifi: false,
  is_five_volt_tolerant: false,
})

export function emptySpecForm(): SpecForm {
  return {
    category: "sensor",
    supply_voltage_min_v: "",
    supply_voltage_max_v: "",
    logic_voltage_v: "",
    input_high_min_v: "",
    current_typ_ma: "",
    current_max_ma: "",
    is_five_volt_tolerant: false,
    datasheet_url: "",
    datasheet_note: "",
    notes: "",
    interfaces: [],
    power_rails: [],
    mcu: emptyMcu(),
    led: { ledProtocol: "", perMeter: false, supportedProtocols: [], outputCurrentMaxMa: "" },
  }
}

export function specToForm(spec: ComponentSpec): SpecForm {
  const attributes = spec.attributes ?? {}
  return {
    category: spec.category,
    supply_voltage_min_v: toText(spec.supply_voltage_min_v),
    supply_voltage_max_v: toText(spec.supply_voltage_max_v),
    logic_voltage_v: toText(spec.logic_voltage_v),
    input_high_min_v: toText(spec.input_high_min_v),
    current_typ_ma: toText(spec.current_typ_ma),
    current_max_ma: toText(spec.current_max_ma),
    is_five_volt_tolerant: spec.is_five_volt_tolerant,
    datasheet_url: spec.datasheet_url,
    datasheet_note: spec.datasheet_note ?? "",
    notes: spec.notes ?? "",
    interfaces: spec.interfaces.map((iface) => ({
      type: iface.type,
      pin_count: String(iface.pin_count),
      i2c_addresses: (iface.i2c_addresses ?? []).map(formatHex).join(", "),
      i2c_address_selectable: iface.i2c_address_selectable,
    })),
    power_rails: spec.power_rails.map((rail) => ({
      label: rail.label,
      voltage_v: toText(rail.voltage_v),
      max_current_ma: toText(rail.max_current_ma),
    })),
    mcu: spec.mcu
      ? {
          digital_pins: String(spec.mcu.digital_pins),
          analog_inputs: String(spec.mcu.analog_inputs),
          analog_inputs_usable_with_wifi: toText(spec.mcu.analog_inputs_usable_with_wifi),
          pwm_pins: String(spec.mcu.pwm_pins),
          i2c_buses: String(spec.mcu.i2c_buses),
          spi_buses: String(spec.mcu.spi_buses),
          uarts: String(spec.mcu.uarts),
          io_voltage_v: String(spec.mcu.io_voltage_v),
          has_wifi: spec.mcu.has_wifi,
          is_five_volt_tolerant: spec.mcu.is_five_volt_tolerant,
        }
      : emptyMcu(),
    led: {
      ledProtocol: attributes.ledProtocol ?? "",
      perMeter: attributes.perMeter ?? false,
      supportedProtocols: attributes.supportedProtocols ?? [],
      outputCurrentMaxMa: toText(attributes.outputCurrentMaxMa),
    },
  }
}

type NumberRule = { required?: boolean; integer?: boolean; min?: number; positive?: boolean }

/**
 * Teksto laukas → skaičius. Priimamas ir kablelis („3,3“), nes taip įprasta
 * lietuviškai. Grąžina `null` tuščiam neprivalomam laukui.
 */
export function parseNumber(text: string, rule: NumberRule = {}): { value: number | null } | { error: string } {
  const trimmed = text.trim()
  if (!trimmed) {
    return rule.required ? { error: "Privalomas laukas" } : { value: null }
  }
  const value = Number(trimmed.replace(",", "."))
  if (!Number.isFinite(value)) {
    return { error: "Įveskite skaičių" }
  }
  if (rule.integer && !Number.isInteger(value)) {
    return { error: "Turi būti sveikasis skaičius" }
  }
  if (rule.positive && value <= 0) {
    return { error: "Turi būti didesnis už 0" }
  }
  if (rule.min !== undefined && value < rule.min) {
    return { error: `Turi būti ne mažesnis už ${rule.min}` }
  }
  return { value }
}

const I2C_ADDRESS_MAX = 0x7f // 7 bitų I2C adresų erdvė

/** „0x76, 0x77“ arba „118 119“ → [0x76, 0x77]. */
export function parseI2cAddresses(text: string): { value: number[] | null } | { error: string } {
  const tokens = text.split(/[\s,;]+/).filter(Boolean)
  if (!tokens.length) {
    return { value: null }
  }
  const addresses: number[] = []
  for (const token of tokens) {
    const value = /^0x[0-9a-f]+$/i.test(token) ? parseInt(token, 16) : /^\d+$/.test(token) ? Number(token) : NaN
    if (Number.isNaN(value) || value > I2C_ADDRESS_MAX) {
      return { error: `Netinkamas I2C adresas „${token}“ (leidžiama 0x00–0x7F)` }
    }
    addresses.push(value)
  }
  return { value: addresses }
}

/** Formos būsena → API kūnas arba klaidos prie laukų. */
export function formToPayload(form: SpecForm): { payload: ComponentSpecPayload } | { errors: FormErrors } {
  const errors: FormErrors = {}
  const number = (path: string, text: string, rule?: NumberRule): number | null => {
    const result = parseNumber(text, rule)
    if ("error" in result) {
      errors[path] = result.error
      return null
    }
    return result.value
  }

  const scalars = Object.fromEntries(
    SCALAR_NUMBER_FIELDS.map((field) => [field, number(field, form[field], { min: 0 })])
  ) as Record<ScalarNumberField, number | null>

  const { supply_voltage_min_v: minV, supply_voltage_max_v: maxV } = scalars
  if (minV !== null && maxV !== null && minV > maxV) {
    errors.supply_voltage_max_v = "Maksimali įtampa turi būti ≥ minimalios"
  }

  const interfaces = form.interfaces.map((iface, index) => {
    const addresses = parseI2cAddresses(iface.i2c_addresses)
    if ("error" in addresses) {
      errors[`interfaces.${index}.i2c_addresses`] = addresses.error
    }
    return {
      type: iface.type,
      pin_count: number(`interfaces.${index}.pin_count`, iface.pin_count, { required: true, integer: true, min: 0 }) ?? 0,
      i2c_addresses: iface.type === "i2c" && "value" in addresses ? addresses.value : null,
      i2c_address_selectable: iface.type === "i2c" && iface.i2c_address_selectable,
    }
  })

  const power_rails = form.power_rails.map((rail, index) => {
    if (!rail.label.trim()) {
      errors[`power_rails.${index}.label`] = "Privalomas laukas"
    }
    return {
      label: rail.label.trim(),
      voltage_v: number(`power_rails.${index}.voltage_v`, rail.voltage_v, { required: true, positive: true }) ?? 0,
      max_current_ma: number(`power_rails.${index}.max_current_ma`, rail.max_current_ma, { positive: true }),
    }
  })

  // MCU galimybės siunčiamos tik plokštėms; kitai kategorijai `null` jas pašalina
  const mcu =
    form.category === "mcu_board"
      ? {
          ...(Object.fromEntries(
            MCU_INTEGER_FIELDS.map((field) => [
              field,
              number(`mcu.${field}`, form.mcu[field], { required: true, integer: true, min: 0 }) ?? 0,
            ])
          ) as Record<McuIntegerField, number>),
          analog_inputs_usable_with_wifi: number(
            "mcu.analog_inputs_usable_with_wifi",
            form.mcu.analog_inputs_usable_with_wifi,
            { integer: true, min: 0 }
          ),
          io_voltage_v: number("mcu.io_voltage_v", form.mcu.io_voltage_v, { required: true, positive: true }) ?? 0,
          has_wifi: form.mcu.has_wifi,
          is_five_volt_tolerant: form.mcu.is_five_volt_tolerant,
        }
      : null

  const attributes = ledAttributes(form, (text) =>
    number("led.outputCurrentMaxMa", text, { positive: true })
  )

  if (Object.keys(errors).length) {
    return { errors }
  }

  return {
    payload: {
      category: form.category,
      ...scalars,
      is_five_volt_tolerant: form.is_five_volt_tolerant,
      datasheet_url: form.datasheet_url.trim(),
      datasheet_note: form.datasheet_note.trim() || null,
      notes: form.notes.trim() || null,
      attributes,
      interfaces,
      power_rails,
      mcu,
    },
  }
}

/**
 * LED atributai: juostos protokolas ir „kiekis metrais“ (bet kuriai
 * kategorijai, kurioje pasirinktas protokolas), valdiklio palaikomi protokolai
 * ir išėjimo srovės riba (tik `led_controller`). Tuščias rinkinys → `null`.
 */
function ledAttributes(form: SpecForm, parseCurrent: (text: string) => number | null): ComponentAttributes | null {
  const attributes: ComponentAttributes = {}
  if (form.led.ledProtocol) {
    attributes.ledProtocol = form.led.ledProtocol
    attributes.perMeter = form.led.perMeter
  }
  if (form.category === "led_controller") {
    attributes.supportedProtocols = form.led.supportedProtocols
    // null = valdiklis juostos srovės nepraleidžia (tik duomenų signalas)
    attributes.outputCurrentMaxMa = parseCurrent(form.led.outputCurrentMaxMa)
  }
  return Object.keys(attributes).length ? attributes : null
}
