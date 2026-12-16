/**
 * Atsakymai → reikalavimai. Čia sprendžiama, ką reiškia „Nežinau“ ir
 * nesuderinami deriniai (pvz., vienos spalvos šviesa + 144 LED/m). Kiekvienas
 * toks sprendimas įrašomas į `assumed`, kad rezultate naudotojas matytų, ką
 * parinkome už jį.
 */
import { findProject, type ProjectIdea } from "./projects"
import {
  LED_LENGTH_MAX_M,
  LED_LENGTH_MIN_M,
  type Assumption,
  type NeedId,
  type OwnedItem,
  type WizardAnswers,
} from "./types"

export type Placement = "computer" | "wall_socket" | "battery"

export interface ResolvedLed {
  addressable: boolean
  density: "30" | "60" | "144" | "cob"
  lengthM: number
  control: "phone" | "dimmer" | "code"
}

export interface Requirements {
  project: ProjectIdea
  needs: NeedId[]
  display: "oled" | "lcd" | null
  wifi: boolean
  placement: Placement
  led: ResolvedLed | null
  usesMcu: boolean
  owned: ReadonlySet<OwnedItem>
  assumed: Assumption[]
}

/** „Nežinau“ numatytosios reikšmės (studento sprendimai, žr. docs/05-apklausa-planas.md). */
export const DEFAULTS = {
  output: "device_display",
  placement: "wall_socket",
  ledLengthM: 2,
} as const

export function resolveAnswers(answers: WizardAnswers): Requirements {
  const project = findProject(answers.projectId)
  const assumed: Assumption[] = []

  const needs = uniqueNeeds(project.id === "custom" ? answers.customNeeds ?? [] : project.needs)

  let output = project.output === "ask" ? answers.output ?? "unknown" : project.output
  if (output === "unknown") {
    output = DEFAULTS.output
    assumed.push({ question: "output", text: "Rezultatą rodysime mažame ekrane pačiame įrenginyje." })
  }

  const led = project.led ? resolveLed(answers, project.led.byCode, assumed) : null

  let placement: Placement = "computer"
  if (!led) {
    const answer = answers.placement ?? "unknown"
    if (answer === "unknown") {
      placement = DEFAULTS.placement
      assumed.push({
        question: "placement",
        text: "Įrenginį maitinsime iš elektros lizdo: tai patikimiausias būdas.",
      })
    } else {
      placement = answer
    }
  }

  const display = output === "device_display" ? project.display : null
  const wifi = output === "phone"
  const usesMcu = needs.length > 0 || display !== null || wifi || led?.control === "code"

  return {
    project,
    needs,
    display,
    wifi,
    placement,
    led,
    usesMcu,
    owned: new Set(answers.owned ?? []),
    assumed,
  }
}

function resolveLed(answers: WizardAnswers, byCode: boolean, assumed: Assumption[]): ResolvedLed {
  const given = answers.led ?? {}

  // Šviesos tipas. Paprastos RGB juostos kataloge nėra: „spalvota“ įgyvendinama
  // adresuojama juosta, kuri gali šviesti ir viena spalva visu ilgiu.
  let light = given.light ?? "unknown"
  if (light === "unknown") {
    light = "effects"
    assumed.push({
      question: "led_light",
      text: "Parinkome spalvotą juostą su efektais: ji moka šviesti ir viena spalva.",
    })
  } else if (light === "single_color" && byCode) {
    light = "effects"
    assumed.push({
      question: "led_light",
      text: "Šviesai su jutikliu parinkome spalvotą juostą: ją valdo įrenginio „smegenys“.",
    })
  }
  const addressable = light !== "single_color"

  let density = given.density ?? "unknown"
  if (density === "unknown") {
    density = addressable ? "60" : "cob"
    assumed.push({
      question: "led_density",
      text: addressable ? "Parinkome įprastą tankį: 60 taškų metre." : "Parinkome vientisą šviesos liniją (COB).",
    })
  } else if (addressable && density === "cob") {
    density = "60"
    assumed.push({
      question: "led_density",
      text: "Vientisa linija būna tik vienos spalvos, todėl spalvotai šviesai parinkome 60 taškų metre.",
    })
  } else if (!addressable && density !== "cob") {
    density = "cob"
    assumed.push({
      question: "led_density",
      text: "Vienos spalvos šviesai parduotuvėje yra vientisa linija (COB), todėl parinkome ją.",
    })
  }

  let lengthM = given.lengthM ?? null
  if (lengthM === null || !Number.isFinite(lengthM)) {
    lengthM = DEFAULTS.ledLengthM
    assumed.push({ question: "led_length", text: `Parinkome ${DEFAULTS.ledLengthM} m juostos.` })
  }
  lengthM = Math.min(LED_LENGTH_MAX_M, Math.max(LED_LENGTH_MIN_M, Math.round(lengthM)))

  let control: ResolvedLed["control"]
  const wanted = given.control ?? "unknown"
  if (byCode) {
    control = "code"
  } else if (wanted === "unknown") {
    control = addressable ? "phone" : "dimmer"
    assumed.push({
      question: "led_control",
      text: addressable
        ? "Juostą valdysite telefonu, programuoti nereikės."
        : "Ryškumą reguliuosite reguliatoriumi, programuoti nereikės.",
    })
  } else if (!addressable && wanted !== "dimmer") {
    control = "dimmer"
    assumed.push({
      question: "led_control",
      text: "Vienos spalvos juostą valdo ryškumo reguliatorius, todėl parinkome jį.",
    })
  } else if (addressable && wanted === "dimmer") {
    control = "phone"
    assumed.push({
      question: "led_control",
      text: "Spalvotai juostai reguliatorius netinka, todėl parinkome valdymą telefonu.",
    })
  } else {
    control = wanted as ResolvedLed["control"]
  }

  return { addressable, density, lengthM, control }
}

function uniqueNeeds(needs: NeedId[]): NeedId[] {
  return [...new Set(needs)]
}
