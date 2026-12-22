/**
 * Rinkinio vedlys: atsakymai → pilnas, varikliu patikrintas rinkinys.
 *
 * Algoritmas:
 *  1. atsakymai → reikalavimai (answers.ts, „Nežinau“ → numatytosios reikšmės);
 *  2. kiekvienai pozicijai (valdiklis, poreikiai, ekranas, juosta, juostos
 *     valdiklis) – kandidatų sąrašas (needs.ts);
 *  3. kandidatų kombinacijos (ne daugiau kaip MAX_CANDIDATE_KITS);
 *  4. kiekviena kombinacija papildoma iki pilno rinkinio (completeness.ts),
 *     tikrinama `evaluateKit` ir taisoma pagal jo pasiūlymus (repair.ts);
 *  5. iš rinkinių be klaidų išrenkamas geriausias leksikografiškai:
 *     mažiau įspėjimų apie dalis → mažiau taisymų → mažiau „Ką dar reikės“ → mažiau
 *     eilučių → pirmenybė.
 * Jei rinkinio be klaidų nėra – paaiškinimas paprasta kalba ir artimiausi
 * tinkami variantai. Rezultatas deterministinis.
 */
import { evaluateKit } from "../engine"
import type { ValidationReport } from "../engine/types"
import { resolveAnswers, type Requirements } from "./answers"
import { completeKit, EXTRA_TEXTS } from "./completeness"
import { lineTitle, makeLine, toSnapshot, type KitLine } from "./kit-lines"
import {
  ADDRESSABLE_STRIPS,
  COB_STRIPS,
  DISPLAY_CANDIDATES,
  FALLBACK_REASON,
  ITEM_REASONS,
  LED_CONTROLLER_BY_CONTROL,
  MCU_CANDIDATES,
  NEED_CANDIDATES,
} from "./needs"
import { NEED_OPTIONS } from "./projects"
import { applySuggestions } from "./repair"
import type {
  Alternative,
  Catalog,
  ItemRole,
  NeedId,
  Recommendation,
  RecommendedItem,
  UnmetNeed,
  WizardAnswers,
} from "./types"

export const MAX_CANDIDATE_KITS = 500

/**
 * Įspėjimai apie montavimą, ne apie dalių suderinamumą (R10: maitinimo
 * įvedimas ilgoje juostoje). Jie neturi įtakos rinkinio pasirinkimui: kitaip
 * vedlys rinktųsi 12 V juostą vien todėl, kad jos R10 netikrina. Naudotojui
 * jie parodomi „Ką dar reikės“ sąraše.
 */
const INSTALLATION_ADVICE_RULE_IDS = ["R10"]
export const MAX_REPAIR_ROUNDS = 3

type Evaluate = (snapshot: Parameters<typeof evaluateKit>[0]) => ValidationReport

interface Slot {
  label: string
  role: ItemRole
  quantity: number
  handles: string[]
}

interface Evaluated {
  lines: KitLine[]
  extras: string[]
  report: ValidationReport
  score: number[]
  signature: string
}

interface SearchResult {
  best: Evaluated | null
  /** Rinkinys su mažiausiai klaidų – paaiškinimui, kodėl nepavyko. */
  closest: Evaluated | null
  considered: number
  /** Pozicija, kuriai kataloge nėra nė vieno kandidato. */
  missingSlot: string | null
}

/** Pirmos klaidos taisyklė → paaiškinimas paprasta kalba. */
const PLAIN_REASONS: Record<string, string> = {
  R1: "Šiam rinkiniui reikia valdiklio, o tinkamo nepavyko parinkti.",
  R2: "Dalims reikia kitokios maitinimo įtampos, nei gali duoti kitos parinktos dalys.",
  R3: "Dalių signalai nesuderinami, o tinkamo signalų tiltelio parduotuvėje nėra.",
  R4: "Parduotuvėje šiuo metu nėra pakankamai galingo maitinimo šaltinio šiam pasirinkimui.",
  R5: "Dvi dalys naudoja tą patį ryšio adresą ir negali veikti kartu.",
  R6: "Valdikliui neužtenka jungčių visoms dalims.",
  R7: "Šie jutikliai negali veikti kartu su Wi‑Fi tame pačiame valdiklyje.",
  R9: "Šiai juostai nėra tinkamo valdiklio pasirinktam valdymo būdui.",
}
const GENERIC_REASON = "Tokio derinio iš parduotuvės prekių sudaryti nepavyko."

const ROLE_ORDER: ItemRole[] = [
  "controller",
  "sensor_or_actuator",
  "display",
  "led_strip",
  "led_control",
  "fix",
  "power",
  "accessory",
]

export function recommendKit(
  answers: WizardAnswers,
  catalog: Catalog,
  evaluate: Evaluate = evaluateKit
): Recommendation {
  const req = resolveAnswers(answers)

  if (!req.usesMcu && !req.led) {
    return {
      ...emptyRecommendation(req),
      unmet: [{ text: "Pasirinkite bent vieną veiksmą, kurį įrenginys turi atlikti.", technical: null }],
    }
  }

  const result = search(req, catalog, evaluate)
  if (result.best) {
    return toRecommendation("complete", result.best, req, catalog, [], [], result.considered)
  }

  const unmetMain = explain(result)

  if (req.led) {
    return {
      ...emptyRecommendation(req),
      unmet: [unmetMain],
      alternatives: ledAlternatives(answers, req, catalog, evaluate),
      consideredKits: result.considered,
    }
  }

  // Ne LED: siūlomas geriausias rinkinys be vieno neįgyvendinamo poreikio
  let considered = result.considered
  let partial: { evaluated: Evaluated; dropped: string } | null = null
  const droppable: Array<{ label: string; req: Requirements }> = [
    ...req.needs.map((need) => ({
      label: needLabel(need),
      req: { ...req, needs: req.needs.filter((entry) => entry !== need) },
    })),
    ...(req.display ? [{ label: "Ekranas", req: { ...req, display: null } }] : []),
  ]
  for (const option of droppable) {
    if (!option.req.needs.length && !option.req.display && !option.req.wifi) {
      continue
    }
    const attempt = search(option.req, catalog, evaluate)
    considered += attempt.considered
    if (attempt.best && (!partial || compare(attempt.best, partial.evaluated) < 0)) {
      partial = { evaluated: attempt.best, dropped: option.label }
    }
  }

  if (!partial) {
    return { ...emptyRecommendation(req), unmet: [unmetMain], consideredKits: considered }
  }
  const unmet: UnmetNeed = {
    text: `„${partial.dropped}“ į šį rinkinį neįtraukta. ${unmetMain.text}`,
    technical: unmetMain.technical,
  }
  return toRecommendation("partial", partial.evaluated, req, catalog, [unmet], [], considered)
}

function search(req: Requirements, catalog: Catalog, evaluate: Evaluate): SearchResult {
  const slots = buildSlots(req, catalog)
  const missing = slots.find((slot) => !slot.handles.length)
  if (missing) {
    return { best: null, closest: null, considered: 0, missingSlot: missing.label }
  }

  let best: Evaluated | null = null
  let closest: Evaluated | null = null
  let considered = 0

  for (const choice of combinations(slots.map((slot) => slot.handles.length))) {
    if (considered >= MAX_CANDIDATE_KITS) {
      break
    }
    const base = slots
      .map((slot, index) =>
        makeLine(catalog, slot.handles[choice[index]], slot.role, {
          quantity: slot.quantity,
          preference: choice[index],
        })
      )
      .filter((line): line is KitLine => line !== null)

    const evaluated = evaluateCandidate(base, req, catalog, evaluate)
    considered++

    if (evaluated.report.summary.errors === 0) {
      if (!best || compare(evaluated, best) < 0) {
        best = evaluated
      }
    } else if (!closest || evaluated.report.summary.errors < closest.report.summary.errors) {
      closest = evaluated
    }
  }

  return { best, closest, considered, missingSlot: null }
}

function buildSlots(req: Requirements, catalog: Catalog): Slot[] {
  const inCatalog = (handles: string[]) => handles.filter((handle) => catalog.has(handle))
  const slots: Slot[] = []

  if (req.usesMcu) {
    slots.push({
      label: "Valdiklis",
      role: "controller",
      quantity: 1,
      handles: inCatalog(MCU_CANDIDATES).filter(
        (handle) => !req.wifi || catalog.get(handle)?.spec.mcu?.hasWifi
      ),
    })
  }
  for (const need of req.needs) {
    slots.push({ label: needLabel(need), role: "sensor_or_actuator", quantity: 1, handles: inCatalog(NEED_CANDIDATES[need]) })
  }
  if (req.display) {
    slots.push({ label: "Ekranas", role: "display", quantity: 1, handles: inCatalog(DISPLAY_CANDIDATES[req.display]) })
  }
  if (req.led) {
    const strips = req.led.density === "cob" ? COB_STRIPS : ADDRESSABLE_STRIPS[req.led.density]
    slots.push({ label: "Šviesos juosta", role: "led_strip", quantity: req.led.lengthM, handles: inCatalog(strips) })
    if (req.led.control !== "code") {
      slots.push({
        label: "Juostos valdiklis",
        role: "led_control",
        quantity: 1,
        handles: inCatalog([LED_CONTROLLER_BY_CONTROL[req.led.control]]),
      })
    }
  }
  return slots
}

function evaluateCandidate(base: KitLine[], req: Requirements, catalog: Catalog, evaluate: Evaluate): Evaluated {
  // Pilnumas → patikra → taisymas, kol niekas nesikeičia. Pilnumas kartojamas,
  // nes taisymas gali pridėti prekę, kuriai pačiai ko nors reikia (MB102 → adapteris).
  let completion = completeKit(base, req, catalog)
  let report = evaluate(toSnapshot(completion.lines, catalog))

  for (let round = 0; round < MAX_REPAIR_ROUNDS; round++) {
    const repaired = applySuggestions(completion.lines, report, catalog, req.owned)
    if (!repaired.changed) {
      break
    }
    completion = completeKit(repaired.lines, req, catalog)
    report = evaluate(toSnapshot(completion.lines, catalog))
  }

  const { lines, extras } = completion
  const componentWarnings = report.results.filter(
    (result) => result.severity === "warning" && !INSTALLATION_ADVICE_RULE_IDS.includes(result.ruleId)
  ).length
  const preference = lines.reduce((sum, line) => sum + line.preference, 0)
  const fixes = lines.filter((line) => line.role === "fix").length
  return {
    lines,
    extras,
    report,
    // Rikiavimas: mažiau įspėjimų → mažiau taisymų (signalų tiltelių ir pan.,
    // paprastesnis sujungimas) → mažiau „Ką dar reikės“ → mažiau eilučių → pirmenybė.
    score: [componentWarnings, fixes, extras.length, lines.length, preference],
    signature: lines
      .map((line) => `${line.handle}:${line.variantId}:${line.quantity}`)
      .sort()
      .join("|"),
  }
}

function compare(a: Evaluated, b: Evaluated): number {
  for (let index = 0; index < a.score.length; index++) {
    if (a.score[index] !== b.score[index]) {
      return a.score[index] - b.score[index]
    }
  }
  return a.signature < b.signature ? -1 : a.signature > b.signature ? 1 : 0
}

/** Visos indeksų kombinacijos (Dekarto sandauga), pradedant nuo pirmenybinių kandidatų. */
function* combinations(sizes: number[]): Generator<number[]> {
  const current = sizes.map(() => 0)
  if (sizes.some((size) => size === 0)) {
    return
  }
  while (true) {
    yield [...current]
    let position = sizes.length - 1
    while (position >= 0 && ++current[position] === sizes[position]) {
      current[position] = 0
      position--
    }
    if (position < 0) {
      return
    }
  }
}

function explain(result: SearchResult): UnmetNeed {
  if (result.missingSlot) {
    return {
      text: `Parduotuvėje šiuo metu nėra tinkamos prekės: ${result.missingSlot.toLowerCase()}.`,
      technical: null,
    }
  }
  const firstError = result.closest?.report.results.find((entry) => entry.severity === "error")
  return {
    text: (firstError && PLAIN_REASONS[firstError.ruleId]) ?? GENERIC_REASON,
    technical: firstError ? `${firstError.ruleId}: ${firstError.message}` : null,
  }
}

/** LED: trumpesnė juosta su tuo pačiu tankiu ir kiti tankiai tokio pat ilgio. */
function ledAlternatives(
  answers: WizardAnswers,
  req: Requirements,
  catalog: Catalog,
  evaluate: Evaluate
): Alternative[] {
  const led = req.led!
  const alternatives: Alternative[] = []
  const withLed = (patch: Partial<NonNullable<WizardAnswers["led"]>>): WizardAnswers => ({
    ...answers,
    led: {
      light: led.addressable ? (answers.led?.light === "rgb" ? "rgb" : "effects") : "single_color",
      density: led.density,
      lengthM: led.lengthM,
      control: led.control,
      ...patch,
    },
  })
  const works = (candidate: WizardAnswers) => search(resolveAnswers(candidate), catalog, evaluate).best !== null

  for (let length = led.lengthM - 1; length >= 1; length--) {
    const candidate = withLed({ lengthM: length })
    if (works(candidate)) {
      alternatives.push({ label: `Trumpesnė juosta: ${length} m`, answers: candidate })
      break
    }
  }

  if (led.addressable) {
    for (const density of ["30", "60", "144"] as const) {
      if (density === led.density) {
        continue
      }
      const candidate = withLed({ density })
      if (works(candidate)) {
        alternatives.push({ label: `${density} taškų metre, ${led.lengthM} m`, answers: candidate })
      }
    }
  }

  return alternatives
}

function toRecommendation(
  status: Recommendation["status"],
  evaluated: Evaluated,
  req: Requirements,
  catalog: Catalog,
  unmet: UnmetNeed[],
  alternatives: Alternative[],
  considered: number
): Recommendation {
  const items: RecommendedItem[] = [...evaluated.lines]
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role))
    .map((line) => ({
      variantId: line.variantId,
      handle: line.handle,
      title: lineTitle(line, catalog),
      quantity: line.quantity,
      role: line.role,
      reason: ITEM_REASONS[line.handle] ?? FALLBACK_REASON,
      ...(line.addedByRule ? { addedByRule: line.addedByRule } : {}),
    }))

  return {
    status,
    items,
    report: evaluated.report,
    assumed: req.assumed,
    unmet,
    extraRequirements: [
      ...evaluated.extras,
      ...(evaluated.report.results.some((result) => result.ruleId === "R10") ? [EXTRA_TEXTS.powerInjection] : []),
    ],
    alternatives,
    consideredKits: considered,
  }
}

function emptyRecommendation(req: Requirements): Recommendation {
  return {
    status: "none",
    items: [],
    report: null,
    assumed: req.assumed,
    unmet: [],
    extraRequirements: [],
    alternatives: [],
    consideredKits: 0,
  }
}

function needLabel(need: NeedId): string {
  return NEED_OPTIONS.find((option) => option.id === need)?.label ?? need
}
