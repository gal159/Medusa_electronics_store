/**
 * Pilnumo papildymai: ko reikia, kad nenusimanantis žmogus surinktų įrenginį
 * be papildomo apsipirkimo. Tai NE suderinamumo taisyklės – papildytą rinkinį
 * vis tiek tikrina variklis. Ko parduotuvė neparduoda, grąžinama kaip
 * `extras` („Ką dar reikės“).
 */
import {
  BREADBOARD_HANDLE,
  EXTERNAL_POWER_HANDLE,
  JUMPER_WIRES_HANDLE,
  LED_PSU_BY_VOLTAGE,
  MICRO_USB_BOARD_HANDLES,
  USB_CABLE_HANDLE,
} from "../engine/catalog-handles"
import type { Requirements } from "./answers"
import { makeLine, type KitLine } from "./kit-lines"
import type { Catalog } from "./types"

export const WALL_ADAPTER_HANDLE = "maitinimo-adapteris-9v-1a"
export const BATTERY_HOLDER_HANDLE = "18650-laikiklis-tp4056"
export const RESISTOR_KIT_HANDLE = "rezistoriu-rinkinys-600"

/**
 * Plokštės su DC lizdu, į kurį tiesiogiai jungiamas adapteris (UNO R3 turi
 * „power jack“, rekomenduojama 7–12 V – Arduino A000066 datasheet). Kitos
 * plokštės (ESP32, Pico, Nano) DC lizdo neturi, joms adapteris be papildomų
 * laidų netinka. TODO(datasheet): patvirtinti lizdo matmenis (adapteris 5,5 × 2,1 mm).
 */
export const DC_JACK_BOARD_HANDLES = ["arduino-uno-r3"]

/** Plokštės, kurių USB kabelio parduotuvėje nėra (jungtis iš seed-components.ts aprašymų). */
const USB_CABLE_EXTRA: Record<string, string> = {
  "arduino-uno-r3": "USB‑B kabelis plokštei prijungti prie kompiuterio (parduotuvėje jo nėra).",
  "arduino-nano": "Mini‑USB kabelis plokštei prijungti prie kompiuterio (parduotuvėje jo nėra).",
}

export const EXTRA_TEXTS = {
  programming: "Kompiuteris programai į įrenginį įkelti (nemokama Arduino IDE programa).",
  usbPower: "Įrenginys maitinamas USB laidu iš kompiuterio arba telefono įkroviklio.",
  usbCharger: "USB įkroviklis į elektros lizdą (pvz., telefono): ši plokštė maitinama per USB.",
  batteryCell: "18650 akumuliatorius: į laikiklį jis neįeina.",
  powerBank: "Išorinė USB baterija (power bank): šiai plokštei baterijos laikiklis netinka.",
  // R10: tas pats sakinys paprasta kalba (Adafruit NeoPixel Überguide, „Distributing Power“)
  powerInjection:
    "Ilga juosta: maitinimo laidus junkite keliose vietose, kas 2 metrus, kitaip tolimas galas švies blankiau ir gelsviau. Papildomi laidai į rinkinį neįeina.",
  mb102Adapter: "Maitinimo adapteris papildomam maitinimo moduliui (parduotuvėje tinkamo nėra).",
  // LED maitinimo šaltinis – blokas su gnybtais 230 V laidui (seed-components.ts aprašymas)
  mainsWiring:
    "Maitinimo blokas prie 230 V tinklo jungiamas laidu per gnybtus. Jei to nedarėte, paprašykite elektriko arba įsigykite bloką su kištuku.",
} as const

export interface Completion {
  lines: KitLine[]
  extras: string[]
}

export function completeKit(base: KitLine[], req: Requirements, catalog: Catalog): Completion {
  const lines = [...base]
  const extras: string[] = []
  const has = (handle: string) => lines.some((line) => line.handle === handle)
  const add = (handle: string, role: KitLine["role"]) => {
    if (has(handle)) {
      return true
    }
    const line = makeLine(catalog, handle, role)
    if (line) {
      lines.push(line)
    }
    return Boolean(line)
  }
  const owns = (item: "breadboard" | "jumper_wires" | "usb_cable") => req.owned.has(item)
  /** Kiek įrenginių jungiama į adapterį (vienas adapteris – vienam lizdui). */
  let adapterUses = 0

  const mcuLine = lines.find((line) => catalog.get(line.handle)?.spec.category === "mcu_board")
  if (mcuLine) {
    extras.push(EXTRA_TEXTS.programming)
    if (!owns("breadboard")) {
      add(BREADBOARD_HANDLE, "accessory")
    }
    if (!owns("jumper_wires")) {
      add(JUMPER_WIRES_HANDLE, "accessory")
    }
    if (!owns("usb_cable")) {
      if (MICRO_USB_BOARD_HANDLES.includes(mcuLine.handle)) {
        add(USB_CABLE_HANDLE, "accessory")
      } else if (USB_CABLE_EXTRA[mcuLine.handle]) {
        extras.push(USB_CABLE_EXTRA[mcuLine.handle])
      }
    }

    if (req.placement === "computer") {
      extras.push(EXTRA_TEXTS.usbPower)
    } else if (req.placement === "wall_socket") {
      if (DC_JACK_BOARD_HANDLES.includes(mcuLine.handle) && railFits(catalog, WALL_ADAPTER_HANDLE, mcuLine.handle)) {
        adapterUses++
      } else {
        extras.push(EXTRA_TEXTS.usbCharger)
      }
    } else if (railFits(catalog, BATTERY_HOLDER_HANDLE, mcuLine.handle) && add(BATTERY_HOLDER_HANDLE, "power")) {
      extras.push(EXTRA_TEXTS.batteryCell)
    } else {
      extras.push(EXTRA_TEXTS.powerBank)
    }
  }

  // DS18B20 1-Wire linijai reikia išorinio pull-up rezistoriaus (DS18B20 datasheet,
  // „Hardware Configuration“). TODO(datasheet): skyriaus pavadinimą ir vertę patvirtinti.
  const needsPullUp = lines.some((line) =>
    catalog.get(line.handle)?.spec.interfaces.some((iface) => iface.type === "onewire")
  )
  if (needsPullUp) {
    add(RESISTOR_KIT_HANDLE, "accessory")
  }

  for (const strip of lines.filter((line) => line.role === "led_strip")) {
    addLedPower(strip, catalog, lines, add)
  }

  // MB102 (pridedamas pagal R4 pasiūlymą) pats maitinamas per DC lizdą 6,5–12 V
  // (component-spec-data.ts, AMS1117 riba) – jam reikia savo adapterio.
  if (has(EXTERNAL_POWER_HANDLE)) {
    if (railFits(catalog, WALL_ADAPTER_HANDLE, EXTERNAL_POWER_HANDLE)) {
      adapterUses++
    } else {
      extras.push(EXTRA_TEXTS.mb102Adapter)
    }
  }

  if (adapterUses > 0 && add(WALL_ADAPTER_HANDLE, "power")) {
    // Kiekis nustatomas (ne didinamas), nes completeKit kartojamas po kiekvieno taisymo
    const adapter = lines.findIndex((line) => line.handle === WALL_ADAPTER_HANDLE)
    lines[adapter] = { ...lines[adapter], quantity: adapterUses }
  } else if (adapterUses > 0) {
    extras.push(EXTRA_TEXTS.usbCharger)
  }

  if (lines.some((line) => LED_PSU_BY_VOLTAGE.some((entry) => entry.handle === line.handle))) {
    extras.push(EXTRA_TEXTS.mainsWiring)
  }

  return { lines, extras }
}

/** Ar šaltinio pirmo bėgelio įtampa patenka į vartotojo maitinimo intervalą (specifikacijos duomenys). */
function railFits(catalog: Catalog, sourceHandle: string, consumerHandle: string): boolean {
  const rail = catalog.get(sourceHandle)?.spec.powerRails[0]
  const consumer = catalog.get(consumerHandle)?.spec
  return Boolean(
    rail &&
      consumer &&
      consumer.supplyVoltageMinV !== null &&
      consumer.supplyVoltageMaxV !== null &&
      rail.voltageV >= consumer.supplyVoltageMinV &&
      rail.voltageV <= consumer.supplyVoltageMaxV
  )
}

/** Juostai – tos pačios įtampos LED maitinimo šaltinis (R2 tikrina įtampą, R4 – srovę). */
function addLedPower(
  strip: KitLine,
  catalog: Catalog,
  lines: KitLine[],
  add: (handle: string, role: KitLine["role"]) => boolean
) {
  const spec = catalog.get(strip.handle)!.spec
  if (spec.supplyVoltageMinV === null || spec.supplyVoltageMaxV === null) {
    return
  }
  const psu = LED_PSU_BY_VOLTAGE.find(
    ({ voltageV }) => voltageV >= spec.supplyVoltageMinV! && voltageV <= spec.supplyVoltageMaxV!
  )
  if (psu && !lines.some((line) => LED_PSU_BY_VOLTAGE.some((entry) => entry.handle === line.handle))) {
    add(psu.handle, "power")
  }
}
