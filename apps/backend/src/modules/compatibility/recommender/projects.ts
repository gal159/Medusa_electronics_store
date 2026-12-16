/**
 * Projekto idėjos (vedlio 1 ekranas) ir veiksmų sąrašas „Kitam projektui“.
 * Siūlomos tik idėjos, kurias katalogas gali įgyvendinti: tai tikrina
 * `recommend.unit.spec.ts` („visos idėjos įgyvendinamos“).
 */
import type { NeedId, OutputChoice, ProjectId } from "./types"

export interface ProjectIdea {
  id: ProjectId
  title: string
  description: string
  needs: NeedId[]
  /** Koks ekranas, jei rezultatą rodome įrenginyje. */
  display: "oled" | "lcd"
  /** Fiksuotas atsakymas arba „ask“ – klausti 2 ekrane. */
  output: Exclude<OutputChoice, "unknown"> | "ask"
  /** LED šaka. `byCode`: juostą valdo mikrovaldiklis (projektas su jutikliu). */
  led: null | { byCode: boolean }
}

export const PROJECTS: ProjectIdea[] = [
  {
    id: "weather-station",
    title: "Oro stotelė namams",
    description: "Rodo temperatūrą, drėgmę ir oro slėgį mažame ekrane.",
    needs: ["weather"],
    display: "oled",
    output: "device_display",
    led: null,
  },
  {
    id: "phone-thermometer",
    title: "Termometras telefone",
    description: "Temperatūrą ir drėgmę matysite telefone per namų Wi‑Fi.",
    needs: ["climate"],
    display: "oled",
    output: "phone",
    led: null,
  },
  {
    id: "water-thermometer",
    title: "Vandens ar lauko termometras",
    description: "Matuoja skysčio arba lauko temperatūrą jutikliu ant laido.",
    needs: ["water_temp"],
    display: "oled",
    output: "ask",
    led: null,
  },
  {
    id: "distance-meter",
    title: "Atstumo matuoklis",
    description: "Rodo atstumą iki kliūties, pavyzdžiui, parkuojant garaže.",
    needs: ["distance"],
    display: "lcd",
    output: "ask",
    led: null,
  },
  {
    id: "motion-light",
    title: "Šviesa, kuri įsijungia įėjus",
    description: "Šviesos juosta įsijungia, kai kas nors praeina pro šalį.",
    needs: ["motion"],
    display: "oled",
    output: "none",
    led: { byCode: true },
  },
  {
    id: "night-light",
    title: "Automatinė naktinė šviesa",
    description: "Šviesos juosta įsijungia, kai sutemsta.",
    needs: ["light"],
    display: "oled",
    output: "none",
    led: { byCode: true },
  },
  {
    id: "led-lighting",
    title: "LED apšvietimas",
    description: "Šviesos juosta lentynai, lovai ar kambariui. Galima ir be programavimo.",
    needs: [],
    display: "oled",
    output: "none",
    led: { byCode: false },
  },
  {
    id: "moving-mechanism",
    title: "Judantis mechanizmas",
    description: "Pavyzdžiui, dėžutė, kuri pati atsidaro: mažas variklis pasuka svirtį.",
    needs: ["servo"],
    display: "oled",
    output: "none",
    led: null,
  },
  {
    id: "custom",
    title: "Kitas projektas",
    description: "Pasirinksite, ką įrenginys turi daryti.",
    needs: [],
    display: "oled",
    output: "ask",
    led: null,
  },
]

export interface NeedOption {
  id: NeedId
  label: string
  /** Saugos ar kitas svarbus įspėjimas prie pasirinkimo. */
  warning?: string
}

/** „Kito projekto“ veiksmai (1b ekranas). */
export const NEED_OPTIONS: NeedOption[] = [
  { id: "weather", label: "Matuoti temperatūrą, drėgmę ir oro slėgį" },
  { id: "climate", label: "Jausti šilumą ir drėgmę" },
  { id: "water_temp", label: "Matuoti skysčio ar lauko temperatūrą" },
  { id: "distance", label: "Matuoti atstumą" },
  { id: "motion", label: "Pastebėti žmogų" },
  { id: "light", label: "Jausti šviesą" },
  { id: "orientation", label: "Jausti pakrypimą ar sukrėtimą" },
  { id: "servo", label: "Pasukti mažą svirtį" },
  { id: "stepper", label: "Lėtai sukti ratuką" },
  {
    id: "relay",
    label: "Įjungti kitą žemos įtampos prietaisą",
    warning: "230 V prietaisus jungti tik specialistui.",
  },
]

export function findProject(id: ProjectId): ProjectIdea {
  const project = PROJECTS.find((entry) => entry.id === id)
  if (!project) {
    // Vedlys – grynas TS be Medusa importų; API kelyje id jau patikrintas Zod schema
    // eslint-disable-next-line @medusajs/use-medusa-error-not-generic-error
    throw new Error(`Nežinomas projektas: ${id}`)
  }
  return project
}
