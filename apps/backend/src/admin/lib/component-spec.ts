/**
 * Admin plėtinių tipai: `/admin/component-specs` atsakymo forma
 * (snake_case, kaip DB modelyje ir `api/admin/component-specs/validators.ts`).
 */

export const SPEC_CATEGORIES = [
  "mcu_board",
  "sensor",
  "display",
  "actuator",
  "power",
  "communication",
  "passive",
  "accessory",
  "led_controller",
] as const
export type SpecCategory = (typeof SPEC_CATEGORIES)[number]

export const CATEGORY_LABELS: Record<SpecCategory, string> = {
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

export const INTERFACE_TYPES = ["i2c", "spi", "uart", "analog_in", "digital_io", "pwm", "onewire"] as const
export type InterfaceType = (typeof INTERFACE_TYPES)[number]

export const INTERFACE_LABELS: Record<InterfaceType, string> = {
  i2c: "I2C",
  spi: "SPI",
  uart: "UART",
  analog_in: "Analoginis įėjimas",
  digital_io: "Skaitmeninis I/O",
  pwm: "PWM",
  onewire: "1-Wire",
}

export const LED_PROTOCOLS = ["ws2812b", "ws2811", "single_color"] as const
export type LedProtocol = (typeof LED_PROTOCOLS)[number]

export const LED_PROTOCOL_LABELS: Record<LedProtocol, string> = {
  ws2812b: "WS2812B (adresuojama, 5 V)",
  ws2811: "WS2811 (adresuojama, 12 V)",
  single_color: "Vienos spalvos",
}

export type ComponentInterface = {
  id?: string
  type: InterfaceType
  pin_count: number
  i2c_addresses: number[] | null
  i2c_address_selectable: boolean
}

export type PowerRail = {
  id?: string
  label: string
  voltage_v: number
  max_current_ma: number | null
}

export type McuCapabilities = {
  digital_pins: number
  analog_inputs: number
  analog_inputs_usable_with_wifi: number | null
  pwm_pins: number
  i2c_buses: number
  spi_buses: number
  uarts: number
  has_wifi: boolean
  io_voltage_v: number
  is_five_volt_tolerant: boolean
}

/** Atitinka `ComponentAttributes` iš `modules/compatibility/engine/types.ts`. */
export type ComponentAttributes = {
  ledProtocol?: LedProtocol
  perMeter?: boolean
  supportedProtocols?: LedProtocol[]
  outputCurrentMaxMa?: number | null
}

export type ComponentSpec = {
  id: string
  category: SpecCategory
  supply_voltage_min_v: number | null
  supply_voltage_max_v: number | null
  logic_voltage_v: number | null
  input_high_min_v: number | null
  is_five_volt_tolerant: boolean
  current_typ_ma: number | null
  current_max_ma: number | null
  datasheet_url: string
  datasheet_note: string | null
  notes: string | null
  attributes: ComponentAttributes | null
  interfaces: ComponentInterface[]
  power_rails: PowerRail[]
  mcu: McuCapabilities | null
}

/** `POST /admin/component-specs(/:id)` kūnas be `product_id`. */
export type ComponentSpecPayload = Omit<ComponentSpec, "id" | "interfaces" | "power_rails"> & {
  interfaces: Omit<ComponentInterface, "id">[]
  power_rails: Omit<PowerRail, "id">[]
}

export const formatHex = (value: number) => `0x${value.toString(16).toUpperCase().padStart(2, "0")}`
