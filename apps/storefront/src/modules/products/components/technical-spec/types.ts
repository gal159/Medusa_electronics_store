/**
 * `GET /store/component-specs` atsakymo forma (snake_case, kaip backend'o
 * modelyje `component_spec`). Laukų sąrašas: backend `STORE_SPEC_FIELDS`.
 */

export type SpecCategory =
  | "mcu_board"
  | "sensor"
  | "display"
  | "actuator"
  | "power"
  | "communication"
  | "passive"
  | "accessory"
  | "led_controller"

export type InterfaceType = "i2c" | "spi" | "uart" | "analog_in" | "digital_io" | "pwm" | "onewire"

export type LedProtocol = "ws2812b" | "ws2811" | "single_color"

export type StoreComponentSpec = {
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
  attributes: {
    ledProtocol?: LedProtocol
    perMeter?: boolean
    supportedProtocols?: LedProtocol[]
    outputCurrentMaxMa?: number | null
  } | null
  interfaces: {
    type: InterfaceType
    pin_count: number
    i2c_addresses: number[] | null
    i2c_address_selectable: boolean
  }[]
  power_rails: {
    label: string
    voltage_v: number
    max_current_ma: number | null
  }[]
  mcu: {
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
  } | null
}
