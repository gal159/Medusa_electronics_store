/**
 * Vedlio ekranų seka ir atsakymų tekstai. Seka priklauso nuo jau duotų
 * atsakymų (pvz., LED projektui klausiama apie juostą, kitiems – apie
 * maitinimą), todėl skaičiuojama iš naujo po kiekvieno atsakymo.
 */
import type {
  LedControl,
  LedDensity,
  LedLight,
  OutputChoice,
  OwnedItem,
  PlacementChoice,
  ProjectIdea,
  WizardAnswers,
} from "../../wizard-types"

export type StepId =
  | "project"
  | "needs"
  | "output"
  | "led_light"
  | "led_density"
  | "led_length"
  | "led_control"
  | "placement"
  | "owned"
  | "result"

export function stepsFor(project: ProjectIdea | null, answers: WizardAnswers | null): StepId[] {
  if (!project || !answers) {
    return ["project"]
  }
  const steps: StepId[] = ["project"]
  if (project.id === "custom") {
    steps.push("needs")
  }
  if (project.output === "ask") {
    steps.push("output")
  }
  if (project.led) {
    const byCode = project.led.byCode
    const single = !byCode && answers.led?.light === "single_color"
    if (!byCode) {
      steps.push("led_light")
    }
    steps.push("led_density", "led_length")
    // Vienos spalvos juostą valdo tik reguliatorius – klausti nėra ko
    if (!byCode && !single) {
      steps.push("led_control")
    }
  } else {
    steps.push("placement")
  }
  const usesMcu = !project.led || project.led.byCode || answers.led?.control === "code"
  if (usesMcu) {
    steps.push("owned")
  }
  steps.push("result")
  return steps
}

/** Eigos juostos etapas: projektas, visi tarpiniai klausimai, rezultatas. */
export type WizardStage = "project" | "questions" | "result"

/** Etapas išvedamas iš esamo ekrano, todėl grįžus atgal persiskaičiuoja pats. */
export function stageFor(step: StepId): WizardStage {
  if (step === "project" || step === "result") {
    return step
  }
  return "questions"
}

export const STEP_TITLES: Record<Exclude<StepId, "result">, string> = {
  project: "Ką norite sukurti?",
  needs: "Ką įrenginys turi daryti?",
  output: "Kur norite matyti rezultatą?",
  led_light: "Kokios šviesos norite?",
  led_density: "Kiek šviesos taškų metre?",
  led_length: "Kokio ilgio juostos reikia?",
  led_control: "Kaip valdysite šviesą?",
  placement: "Kur įrenginys veiks?",
  owned: "Ar jau turite šių priemonių?",
}

type Choice<T extends string> = { value: T; title: string; description?: string }

export const OUTPUT_OPTIONS: Choice<OutputChoice>[] = [
  { value: "device_display", title: "Mažame ekrane ant įrenginio" },
  { value: "phone", title: "Telefone", description: "Per namų Wi‑Fi tinklą." },
  { value: "none", title: "Rodyti nereikia" },
]

export const LIGHT_OPTIONS: Choice<LedLight>[] = [
  { value: "single_color", title: "Vienos spalvos", description: "Pvz., šilta balta lentynai ar laiptams." },
  { value: "rgb", title: "Spalvotos", description: "Galėsite pasirinkti bet kurią spalvą." },
  { value: "effects", title: "Spalvotos su efektais", description: "Bėgančios šviesos, vaivorykštė, mirgėjimas." },
]

export const DENSITY_OPTIONS: Array<Choice<Exclude<LedDensity, "unknown">> & { addressable: boolean }> = [
  { value: "30", title: "30 taškų metre", description: "Matyti atskiri taškai, mažiau šviesos, pigiausia.", addressable: true },
  { value: "60", title: "60 taškų metre", description: "Įprastas pasirinkimas daugeliui vietų.", addressable: true },
  {
    value: "144",
    title: "144 taškai metre",
    description: "Taškai beveik susilieja, labai ryšku. Reikia galingo maitinimo bloko.",
    addressable: true,
  },
  { value: "cob", title: "Vientisa linija (COB)", description: "Jokių taškų, tolygi šviesa.", addressable: false },
]

export const CONTROL_OPTIONS: Choice<LedControl>[] = [
  { value: "phone", title: "Telefonu", description: "Programėlė, programuoti nereikia." },
  { value: "code", title: "Programuosiu pats", description: "Reikės mikrovaldiklio plokštės." },
]

export const PLACEMENT_OPTIONS: Choice<PlacementChoice>[] = [
  { value: "computer", title: "Prie kompiuterio", description: "Maitinsis USB laidu iš kompiuterio." },
  { value: "wall_socket", title: "Prie elektros lizdo", description: "Veiks nuolat, pvz., ant lentynos." },
  { value: "battery", title: "Be laidų, iš baterijos", description: "Pvz., lauke ar kitame kambaryje." },
]

export const OWNED_OPTIONS: Choice<OwnedItem>[] = [
  { value: "breadboard", title: "Maketavimo plokštė", description: "Dalims sujungti be litavimo." },
  { value: "jumper_wires", title: "Jungiamieji laidai" },
  { value: "usb_cable", title: "USB kabelis plokštei" },
]

export type SummaryAnswer = { id: string; label: string; value: string }

const UNKNOWN_ANSWER = "Parinksime patys"

/**
 * Suvestinei „Mano projektas“: jau duoti atsakymai tik tų klausimų, kurie yra
 * dabartinėje sekoje. Paslėpto klausimo atsakymas nerodomas.
 */
export function summaryAnswersFor(steps: StepId[], answers: WizardAnswers | null): SummaryAnswer[] {
  if (!answers) {
    return []
  }
  const rows: SummaryAnswer[] = []
  if (steps.includes("output") && answers.output) {
    const title = OUTPUT_OPTIONS.find((option) => option.value === answers.output)?.title
    rows.push({ id: "output", label: "Rezultatą matysite", value: title ?? UNKNOWN_ANSWER })
  }
  if (steps.includes("placement") && answers.placement) {
    const title = PLACEMENT_OPTIONS.find((option) => option.value === answers.placement)?.title
    rows.push({ id: "placement", label: "Įrenginys veiks", value: title ?? UNKNOWN_ANSWER })
  }
  if (steps.includes("owned") && answers.owned?.length) {
    const titles = OWNED_OPTIONS.filter((option) => answers.owned?.includes(option.value)).map((option) => option.title)
    rows.push({ id: "owned", label: "Jau turite", value: titles.join(", ") })
  }
  return rows
}
