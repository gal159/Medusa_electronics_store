/**
 * Rinkinio vedlio (FR-15) tipai. Vedlys yra grynas TypeScript, kaip ir
 * variklis: gauna atsakymus ir jau įkeltą katalogą, grąžina rinkinį. Patikrą
 * atlieka tas pats `evaluateKit` (R1–R10), todėl vedlys savų suderinamumo
 * taisyklių neturi.
 */
import type { ComponentSpecSnapshot, ValidationReport } from "../engine/types"

export const PROJECT_IDS = [
  "weather-station",
  "phone-thermometer",
  "water-thermometer",
  "distance-meter",
  "motion-light",
  "night-light",
  "led-lighting",
  "moving-mechanism",
  "custom",
] as const
export type ProjectId = (typeof PROJECT_IDS)[number]

/** Ką įrenginys turi daryti (jutikliai ir pavaros). Ekranas ir Wi-Fi – atskirai. */
export const NEED_IDS = [
  "weather",
  "climate",
  "water_temp",
  "distance",
  "motion",
  "light",
  "orientation",
  "servo",
  "stepper",
  "relay",
] as const
export type NeedId = (typeof NEED_IDS)[number]

export const OUTPUT_CHOICES = ["device_display", "phone", "none", "unknown"] as const
export type OutputChoice = (typeof OUTPUT_CHOICES)[number]

export const PLACEMENT_CHOICES = ["computer", "wall_socket", "battery", "unknown"] as const
export type PlacementChoice = (typeof PLACEMENT_CHOICES)[number]

export const LED_LIGHTS = ["single_color", "rgb", "effects", "unknown"] as const
export type LedLight = (typeof LED_LIGHTS)[number]

export const LED_DENSITIES = ["30", "60", "144", "cob", "unknown"] as const
export type LedDensity = (typeof LED_DENSITIES)[number]

export const LED_CONTROLS = ["phone", "dimmer", "code", "unknown"] as const
export type LedControl = (typeof LED_CONTROLS)[number]

export const OWNED_ITEMS = ["breadboard", "jumper_wires", "usb_cable"] as const
export type OwnedItem = (typeof OWNED_ITEMS)[number]

export const LED_LENGTH_MIN_M = 1
export const LED_LENGTH_MAX_M = 20

export interface LedAnswers {
  light?: LedLight
  density?: LedDensity
  lengthM?: number | null
  control?: LedControl
}

/** Naudotojo atsakymai. Nepateiktas atsakymas reiškia „Nežinau“. */
export interface WizardAnswers {
  projectId: ProjectId
  /** Tik „Kitas projektas“ keliui. */
  customNeeds?: NeedId[]
  output?: OutputChoice
  placement?: PlacementChoice
  led?: LedAnswers
  owned?: OwnedItem[]
}

/** Katalogo prekė su visais variantais (vedlys renkasi variantus, ne prekes). */
export interface CatalogVariant {
  variantId: string
  title: string | null
  metadata?: Record<string, unknown> | null
}

export interface CatalogProduct {
  handle: string
  spec: ComponentSpecSnapshot
  variants: CatalogVariant[]
}

export type Catalog = ReadonlyMap<string, CatalogProduct>

export type ItemRole =
  | "controller"
  | "sensor_or_actuator"
  | "display"
  | "led_strip"
  | "led_control"
  | "power"
  | "accessory"
  | "fix"

export interface RecommendedItem {
  variantId: string
  handle: string
  title: string
  quantity: number
  role: ItemRole
  /** Paprastos kalbos sakinys „kam to reikia“. */
  reason: string
  /** Jei prekę pridėjo patikros pasiūlymas – taisyklės id (pvz., „R3“). */
  addedByRule?: string
}

export type QuestionId = "output" | "placement" | "led_light" | "led_density" | "led_length" | "led_control"

/** Ką vedlys nusprendė už naudotoją (atsakymas „Nežinau“ arba nesuderinamas derinys). */
export interface Assumption {
  question: QuestionId
  text: string
}

export interface UnmetNeed {
  /** Paprastos kalbos paaiškinimas. */
  text: string
  /** Variklio pranešimas („Techninė patikra“). */
  technical: string | null
}

/** Artimiausias tinkamas variantas, kai prašyto rinkinio sudaryti nepavyko. */
export interface Alternative {
  label: string
  answers: WizardAnswers
}

export interface Recommendation {
  /** complete – viskas įvykdyta; partial – be kai kurių poreikių; none – rinkinio nėra. */
  status: "complete" | "partial" | "none"
  items: RecommendedItem[]
  report: ValidationReport | null
  assumed: Assumption[]
  unmet: UnmetNeed[]
  /** Ko parduotuvė neparduoda, bet reikės (kompiuteris, kabelis, akumuliatorius). */
  extraRequirements: string[]
  alternatives: Alternative[]
  /** Kiek kandidatinių rinkinių patikrinta varikliu (stebimumui ir NFR-1). */
  consideredKits: number
}
