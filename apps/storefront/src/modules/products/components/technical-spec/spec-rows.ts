import type { InterfaceType, LedProtocol, SpecCategory, StoreComponentSpec } from "./types"

/**
 * Specifikacijos pavertimas pirkėjui skirtomis eilutėmis „pavadinimas: vertė“.
 * Gryna funkcija: rodomos tik užpildytos vertės, skaičiai lietuvišku formatu
 * (3,3 V). Etiketės sutampa su admin widget'u (backend `admin/lib/component-spec.ts`).
 */

export type SpecRow = { label: string; value: string }

const CATEGORY_LABELS: Record<SpecCategory, string> = {
  mcu_board: "Mikrovaldiklio plokštė",
  sensor: "Jutiklis",
  display: "Ekranas",
  actuator: "Pavara / vykdiklis",
  power: "Maitinimas",
  communication: "Ryšio modulis",
  passive: "Pasyvus komponentas",
  accessory: "Priedas",
  led_controller: "LED valdiklis",
}

const INTERFACE_LABELS: Record<InterfaceType, string> = {
  i2c: "I2C",
  spi: "SPI",
  uart: "UART",
  analog_in: "Analoginis įėjimas",
  digital_io: "Skaitmeninis I/O",
  pwm: "PWM",
  onewire: "1-Wire",
}

const LED_PROTOCOL_LABELS: Record<LedProtocol, string> = {
  ws2812b: "WS2812B (adresuojama, 5 V)",
  ws2811: "WS2811 (adresuojama, 12 V)",
  single_color: "Vienos spalvos",
}

const numberFormat = new Intl.NumberFormat("lt-LT", { maximumFractionDigits: 4 })

export const formatNumber = (value: number) => numberFormat.format(value)
export const formatVolts = (value: number) => `${formatNumber(value)} V`
export const formatMa = (value: number) => `${formatNumber(value)} mA`
export const formatHex = (address: number) => `0x${address.toString(16).toUpperCase().padStart(2, "0")}`

function supplyVoltage(min: number | null, max: number | null): string | null {
  if (min === null && max === null) return null
  if (min === null || max === null) return formatVolts((min ?? max) as number)
  return min === max ? formatVolts(min) : `${formatNumber(min)}–${formatVolts(max)}`
}

function current(typ: number | null, max: number | null): string | null {
  if (typ === null && max === null) return null
  // Kai žinoma tik tipinė srovė (pvz., ESP32 – datasheet Max nenurodo),
  // tai pasakoma aiškiai, kad nebūtų palaikyta didžiausia.
  if (max === null) return `tipinė ${formatMa(typ as number)}`
  if (typ === null || typ === max) return formatMa(max)
  return `tipinė ${formatMa(typ)}, maks. ${formatMa(max)}`
}

function interfaceText(iface: StoreComponentSpec["interfaces"][number]): string {
  const pins = `${INTERFACE_LABELS[iface.type] ?? iface.type} (${iface.pin_count} kont.)`
  if (!iface.i2c_addresses?.length) return pins
  const addresses = iface.i2c_addresses.map(formatHex).join(", ")
  return `${pins}, adresas ${addresses}${iface.i2c_address_selectable ? " (pasirenkamas)" : ""}`
}

function mcuText(mcu: NonNullable<StoreComponentSpec["mcu"]>): string {
  const adc =
    mcu.analog_inputs_usable_with_wifi === null
      ? `${mcu.analog_inputs}`
      : `${mcu.analog_inputs} (su Wi-Fi ${mcu.analog_inputs_usable_with_wifi})`
  return [
    `GPIO ${mcu.digital_pins}`,
    `ADC ${adc}`,
    `PWM ${mcu.pwm_pins}`,
    `I2C ${mcu.i2c_buses}`,
    `SPI ${mcu.spi_buses}`,
    `UART ${mcu.uarts}`,
  ].join(", ")
}

export function specRows(spec: StoreComponentSpec): SpecRow[] {
  const rows: (SpecRow | null)[] = [
    { label: "Tipas", value: CATEGORY_LABELS[spec.category] ?? spec.category },
    row("Maitinimo įtampa", supplyVoltage(spec.supply_voltage_min_v, spec.supply_voltage_max_v)),
    row("Išėjimų loginis lygis", spec.logic_voltage_v === null ? null : formatVolts(spec.logic_voltage_v)),
    row("Įėjimo HIGH lygis (min.)", spec.input_high_min_v === null ? null : formatVolts(spec.input_high_min_v)),
    row("Srovė", current(spec.current_typ_ma, spec.current_max_ma)),
    row("Sąsajos", spec.interfaces.length ? spec.interfaces.map(interfaceText).join("; ") : null),
    row(
      "Maitinimo išėjimai",
      spec.power_rails.length
        ? spec.power_rails
            .map(
              (rail) =>
                `${rail.label}: ${formatVolts(rail.voltage_v)}${
                  rail.max_current_ma === null ? "" : `, iki ${formatMa(rail.max_current_ma)}`
                }`
            )
            .join("; ")
        : null
    ),
    row("Mikrovaldiklio išvadai", spec.mcu ? mcuText(spec.mcu) : null),
    row("I/O įtampa", spec.mcu ? formatVolts(spec.mcu.io_voltage_v) : null),
    row("Wi-Fi", spec.mcu ? (spec.mcu.has_wifi ? "Yra" : "Nėra") : null),
    // MCU plokštei 5 V tolerancija nurodoma jos I/O išvadams (mcu), kitiems – modulio
    // įėjimams. Be signalinių sąsajų (maitinimas, priedai) eilutė nerodoma: „Ne“ klaidintų.
    row(
      "Toleruoja 5 V signalus",
      spec.mcu || spec.interfaces.length
        ? (spec.mcu ? spec.mcu.is_five_volt_tolerant : spec.is_five_volt_tolerant)
          ? "Taip"
          : "Ne"
        : null
    ),
    row(
      "LED juosta",
      spec.attributes?.ledProtocol
        ? `${LED_PROTOCOL_LABELS[spec.attributes.ledProtocol]}${
            spec.attributes.perMeter ? "; srovė nurodyta 1 m" : ""
          }`
        : null
    ),
    row(
      "Valdomos juostos",
      spec.attributes?.supportedProtocols?.length
        ? spec.attributes.supportedProtocols.map((protocol) => LED_PROTOCOL_LABELS[protocol]).join("; ")
        : null
    ),
    row(
      "Valdiklio išėjimo srovė",
      spec.attributes?.supportedProtocols
        ? spec.attributes.outputCurrentMaxMa == null
          ? "tik duomenų signalas"
          : `iki ${formatMa(spec.attributes.outputCurrentMaxMa)}`
        : null
    ),
  ]
  return rows.filter((entry): entry is SpecRow => entry !== null)
}

/**
 * Pastaba pirkėjui. Vidinė žymė `TODO(datasheet)` (neįrodyta vertė) neslepiama,
 * bet perrašoma suprantamai, kad pirkėjas žinotų, jog duomuo dar tikslinamas.
 */
export function publicNote(notes: string | null): string | null {
  if (!notes?.trim()) return null
  return notes.replace(/TODO\(datasheet\):?\s*/g, "Tikslinama pagal gamintojo duomenis: ")
}

function row(label: string, value: string | null): SpecRow | null {
  return value === null ? null : { label, value }
}
