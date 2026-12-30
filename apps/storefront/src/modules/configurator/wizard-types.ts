/**
 * Rinkinio vedlio tipai. Atspindi backend'o
 * apps/backend/src/modules/compatibility/recommender/types.ts ir
 * GET /store/kit-wizard, POST /store/kit-wizard/recommend atsakymus.
 */
import type { ValidationReport } from "./types"

export type ProjectId =
  | "weather-station"
  | "phone-thermometer"
  | "water-thermometer"
  | "distance-meter"
  | "motion-light"
  | "night-light"
  | "led-lighting"
  | "moving-mechanism"
  | "custom"

export type NeedId =
  | "weather"
  | "climate"
  | "water_temp"
  | "distance"
  | "motion"
  | "light"
  | "orientation"
  | "servo"
  | "stepper"
  | "relay"

export type OutputChoice = "device_display" | "phone" | "none" | "unknown"
export type PlacementChoice = "computer" | "wall_socket" | "battery" | "unknown"
export type LedLight = "single_color" | "rgb" | "effects" | "unknown"
export type LedDensity = "30" | "60" | "144" | "cob" | "unknown"
export type LedControl = "phone" | "dimmer" | "code" | "unknown"
export type OwnedItem = "breadboard" | "jumper_wires" | "usb_cable"

export type WizardAnswers = {
  projectId: ProjectId
  customNeeds?: NeedId[]
  output?: OutputChoice
  placement?: PlacementChoice
  led?: {
    light?: LedLight
    density?: LedDensity
    lengthM?: number | null
    control?: LedControl
  }
  owned?: OwnedItem[]
}

export type ProjectIdea = {
  id: ProjectId
  title: string
  description: string
  needs: NeedId[]
  display: "oled" | "lcd"
  output: Exclude<OutputChoice, "unknown"> | "ask"
  led: null | { byCode: boolean }
}

export type NeedOption = { id: NeedId; label: string; warning?: string }

export type WizardData = { projects: ProjectIdea[]; need_options: NeedOption[] }

export type RecommendedItem = {
  variantId: string
  handle: string
  title: string
  quantity: number
  role: string
  reason: string
  addedByRule?: string
}

export type Recommendation = {
  status: "complete" | "partial" | "none"
  items: RecommendedItem[]
  report: ValidationReport | null
  assumed: Array<{ question: string; text: string }>
  unmet: Array<{ text: string; technical: string | null }>
  extraRequirements: string[]
  alternatives: Array<{ label: string; answers: WizardAnswers }>
  consideredKits: number
}

/** Juostos ilgio ribos (sutampa su backend'o LED_LENGTH_MIN_M / LED_LENGTH_MAX_M). */
export const LED_LENGTH_MIN_M = 1
export const LED_LENGTH_MAX_M = 20

/** URL parametras, kuriuo vedlys atidaromas su jau pasirinktu projektu (`/configurator/vedlys?projektas=led-lighting`). */
export const WIZARD_PROJECT_PARAM = "projektas"
