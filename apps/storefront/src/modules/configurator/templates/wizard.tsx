"use client"

import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState, useTransition } from "react"

import { recommendKit } from "@lib/data/kit-wizard"
import { saveKitAndAddToCart } from "@lib/data/kits"
import { notifyCartUpdated } from "@lib/util/cart-events"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

import LedDensityArt from "../components/wizard/led-density-art"
import { needVisualFor } from "../components/wizard/need-illustrations"
import NeedOptionsGrid from "../components/wizard/need-options-grid"
import OptionCard from "../components/wizard/option-card"
import ProjectCard from "../components/wizard/project-card"
import ProjectSummary from "../components/wizard/project-summary"
import {
  CONTROL_OPTIONS,
  DENSITY_OPTIONS,
  LIGHT_OPTIONS,
  OUTPUT_OPTIONS,
  OWNED_OPTIONS,
  PLACEMENT_OPTIONS,
  STEP_TITLES,
  stageFor,
  stepsFor,
  summaryAnswersFor,
  type StepId,
} from "../components/wizard/steps"
import WizardStages from "../components/wizard/wizard-stages"
import styles from "../components/wizard/wizard.module.css"
import WizardResult from "../components/wizard/wizard-result"
import type { ConfiguratorProduct } from "../types"
import {
  LED_LENGTH_MAX_M,
  LED_LENGTH_MIN_M,
  type NeedId,
  type OwnedItem,
  type ProjectIdea,
  type Recommendation,
  type WizardAnswers,
  type WizardData,
} from "../wizard-types"

type Props = {
  wizard: WizardData
  products: ConfiguratorProduct[]
  countryCode: string
  /** Projektas iš URL (`?projektas=`); nežinomas id ignoruojamas. */
  initialProjectId?: string
}

const DEFAULT_LENGTH_M = 2

/** Užklausos rezultatas su atsakymų objektu, kuriam jis gautas. */
type Keyed<T> = { answers: WizardAnswers; value: T }

function answersForProject(idea: ProjectIdea): WizardAnswers {
  return { projectId: idea.id, ...(idea.id === "custom" ? { customNeeds: [] } : {}) }
}

/**
 * Rinkinio vedlys (FR-15): keli paprasti klausimai → pilnas rinkinys.
 * Rinkinį sudaro ir patikrina backend'as (POST /store/kit-wizard/recommend),
 * čia tik klausimų seka ir rezultato rodymas. Kiekvienas klausimas turi
 * „Nežinau“: tada backend'as parenka numatytąją reikšmę ir tai parodo.
 */
export default function WizardTemplate({ wizard, products, countryCode, initialProjectId }: Props) {
  const router = useRouter()
  const initialProject = wizard.projects.find((entry) => entry.id === initialProjectId) ?? null
  const [answers, setAnswers] = useState<WizardAnswers | null>(() =>
    initialProject ? answersForProject(initialProject) : null
  )
  // Projektas jau pasirinktas, todėl pradedama nuo kito klausimo; „Atgal“ grąžina į projektų sąrašą
  const [stepIndex, setStepIndex] = useState(initialProject ? 1 : 0)
  const [lengthDraft, setLengthDraft] = useState(DEFAULT_LENGTH_M)
  // Rezultatas ir klaida saugomi kartu su atsakymais, kuriems jie gauti
  const [recommendationFor, setRecommendationFor] = useState<Keyed<Recommendation> | null>(null)
  const [requestErrorFor, setRequestErrorFor] = useState<Keyed<string> | null>(null)
  const [isLoading, startLoading] = useTransition()
  const [isSaving, startSaving] = useTransition()
  const [saveError, setSaveError] = useState<string | null>(null)

  const project = wizard.projects.find((entry) => entry.id === answers?.projectId) ?? null
  // Rodomas tik dabartinių atsakymų rezultatas: greitai perjungus alternatyvą,
  // grįžus ar pradėjus iš naujo vėluojantis senos užklausos atsakymas nerodomas
  const recommendation = recommendationFor?.answers === answers ? recommendationFor.value : null
  const requestError = requestErrorFor?.answers === answers ? requestErrorFor.value : null
  const steps = stepsFor(project, answers)
  const step: StepId = steps[Math.min(stepIndex, steps.length - 1)]
  const productByVariant = useMemo(
    () => new Map(products.map((product) => [product.variantId, product])),
    [products]
  )

  const runRecommendation = (next: WizardAnswers) => {
    setRecommendationFor(null)
    setRequestErrorFor(null)
    startLoading(async () => {
      try {
        const result = await recommendKit(next)
        if (!result || !Array.isArray(result.items)) {
          throw new Error("Serveris grąžino neteisingą atsakymą")
        }
        setRecommendationFor({ answers: next, value: result })
      } catch (error) {
        setRequestErrorFor({ answers: next, value: requestErrorText(error) })
      }
    })
  }

  /** Išsaugo atsakymą ir pereina į kitą ekraną (sekos ilgis gali pasikeisti). */
  const answer = (next: WizardAnswers) => {
    const nextSteps = stepsFor(wizard.projects.find((entry) => entry.id === next.projectId) ?? null, next)
    const currentIndex = nextSteps.indexOf(step)
    const nextIndex = Math.min(currentIndex + 1, nextSteps.length - 1)
    setAnswers(next)
    setStepIndex(nextIndex)
    if (nextSteps[nextIndex] === "result") {
      runRecommendation(next)
    }
  }

  const chooseProject = (idea: ProjectIdea) => {
    setLengthDraft(DEFAULT_LENGTH_M)
    answer(answersForProject(idea))
  }

  const back = () => setStepIndex((index) => Math.max(0, index - 1))

  // ---- „Kitas projektas“: funkcijų pasirinkimai ir suvestinė „Mano projektas“ ----

  const setNeeds = (customNeeds: NeedId[]) => {
    if (!answers) {
      return
    }
    setAnswers({ ...answers, customNeeds })
    // Nelikus nė vienos funkcijos tolesni klausimai neturi prasmės – grįžtame prie funkcijų
    const needsIndex = steps.indexOf("needs")
    if (customNeeds.length === 0 && needsIndex >= 0 && stepIndex > needsIndex) {
      setStepIndex(needsIndex)
    }
  }

  const toggleNeed = (id: NeedId) => setNeeds(toggle<NeedId>(answers?.customNeeds ?? [], id))

  const restart = () => {
    setAnswers(null)
    setStepIndex(0)
    setRecommendationFor(null)
    setRequestErrorFor(null)
  }

  const tryAlternative = (alternative: WizardAnswers) => {
    setAnswers(alternative)
    setLengthDraft(alternative.led?.lengthM ?? DEFAULT_LENGTH_M)
    setStepIndex(stepsFor(project, alternative).length - 1)
    runRecommendation(alternative)
  }

  const addToCart = () => {
    if (!recommendation || !project) {
      return
    }
    setSaveError(null)
    startSaving(async () => {
      try {
        await saveKitAndAddToCart({
          name: project.title,
          items: recommendation.items.map((item) => ({ variant_id: item.variantId, quantity: item.quantity })),
          countryCode,
        })
        notifyCartUpdated()
        router.push(`/${countryCode}/cart`)
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "Nepavyko įdėti rinkinio į krepšelį")
      }
    })
  }

  const led = answers?.led ?? {}
  const byCode = Boolean(project?.led?.byCode)
  const stage = stageFor(step)
  const showSummary = project?.id === "custom" && stage === "questions" && answers !== null
  const selectedNeeds = answers?.customNeeds ?? []
  // Suvestinės eilės tvarka sutampa su kortelių tvarka, ne su paspaudimų
  const summaryNeeds = wizard.need_options
    .filter((option) => selectedNeeds.includes(option.id))
    .map((option) => ({ id: option.id, label: needVisualFor(option.id)?.short ?? option.label }))
  const summaryNext =
    step === "needs"
      ? { onNext: () => answers && answer(answers), nextDisabled: selectedNeeds.length === 0 }
      : step === "owned"
        ? { onNext: () => answers && answer(answers), nextDisabled: false }
        : {}
  // Tarpiniai klausimai be projekto pasirinkimo ir rezultato
  const questionCount = steps.length - 2

  // Pasikeitus ekranui fokusas perkeliamas į naują žingsnį (klaviatūrai ir ekrano skaitytuvui)
  const stepRef = useRef<HTMLElement>(null)
  const previousStep = useRef(step)
  useEffect(() => {
    if (previousStep.current !== step) {
      previousStep.current = step
      stepRef.current?.focus()
    }
  }, [step])

  const unknownCard = (onSelect: () => void, selected = false) => (
    <OptionCard title="Nežinau" description="Parinksime patys." muted selected={selected} onSelect={onSelect} testId="wizard-unknown" />
  )

  return (
    <div className={styles.wizard} data-testid="wizard">
      <div className={styles.head}>
        <h1 className={styles.title}>Rinkinio vedlys</h1>
        <div className={styles.selfLinkWrap}>
          <LocalizedClientLink href="/configurator" className={styles.selfLink} data-testid="wizard-configurator-link">
            Rinktis komponentus patiems
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M6 14 14 6M7 6h7v7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </LocalizedClientLink>
        </div>
        <p className={styles.lead}>
          Atsakykite į kelis klausimus – parinksime komponentus ir patikrinsime jų suderinamumą.
        </p>
      </div>

      <WizardStages stage={stage} />

      <section
        ref={stepRef}
        tabIndex={-1}
        className={styles.step}
        aria-labelledby={step === "result" ? undefined : "wizard-step-title"}
        aria-label={step === "result" ? "Jūsų rinkinys" : undefined}
        data-step={step}
      >
        <div className={showSummary ? styles.branch : undefined}>
          <div className="min-w-0">
            {step !== "result" && (
              <div className={styles.stepHead}>
                <h2 id="wizard-step-title" className={styles.stepTitle}>
                  {STEP_TITLES[step]}
                </h2>
                {stage === "questions" && (
                  <span className={styles.questionCount} data-testid="wizard-progress">
                    Klausimas {stepIndex} iš {questionCount}
                  </span>
                )}
              </div>
            )}

            {step === "project" && (
              <div className={styles.grid}>
                {wizard.projects.map((idea, index) => (
                  <ProjectCard
                    key={idea.id}
                    idea={idea}
                    current={answers?.projectId === idea.id}
                    eager={index < 3}
                    onPick={() => chooseProject(idea)}
                  />
                ))}
              </div>
            )}

            <div className={`${styles.questions} flex flex-col gap-6`}>
              {step === "needs" && answers && (
                <div>
                  <p className={styles.stepLead}>Pasirinkite vieną ar kelias funkcijas.</p>
                  <NeedOptionsGrid options={wizard.need_options} selected={selectedNeeds} onToggle={toggleNeed} />
                </div>
              )}

              {step === "output" && answers && (
                <div className="grid grid-cols-1 gap-3 small:grid-cols-2" role="radiogroup">
                  {OUTPUT_OPTIONS.map((option) => (
                    <OptionCard
                      key={option.value}
                      title={option.title}
                      description={option.description}
                      selected={answers.output === option.value}
                      onSelect={() => answer({ ...answers, output: option.value })}
                      testId={`wizard-output-${option.value}`}
                    />
                  ))}
                  {unknownCard(() => answer({ ...answers, output: "unknown" }), answers.output === "unknown")}
                </div>
              )}

              {step === "led_light" && answers && (
                <div className="grid grid-cols-1 gap-3 small:grid-cols-2" role="radiogroup">
                  {LIGHT_OPTIONS.map((option) => (
                    <OptionCard
                      key={option.value}
                      title={option.title}
                      description={option.description}
                      selected={led.light === option.value}
                      onSelect={() =>
                        answer({
                          ...answers,
                          // Vienos spalvos šviesai tinka tik COB juosta su reguliatoriumi
                          led:
                            option.value === "single_color"
                              ? { ...led, light: option.value, density: "cob", control: "dimmer" }
                              : {
                                  ...led,
                                  light: option.value,
                                  density: led.density === "cob" ? undefined : led.density,
                                  control: led.control === "dimmer" ? undefined : led.control,
                                },
                        })
                      }
                      testId={`wizard-light-${option.value}`}
                    />
                  ))}
                  {unknownCard(() => answer({ ...answers, led: { ...led, light: "unknown" } }), led.light === "unknown")}
                </div>
              )}

              {step === "led_density" && answers && (
                <div className="grid grid-cols-1 gap-3 small:grid-cols-2" role="radiogroup">
                  {DENSITY_OPTIONS.map((option) => {
                    const single = led.light === "single_color"
                    const fits = option.addressable ? !single : !byCode && single
                    const hint = option.addressable
                      ? "Tik spalvotai šviesai."
                      : byCode
                        ? "Šviesai su jutikliu reikia spalvotos juostos."
                        : "Tik vienos spalvos šviesai."
                    return (
                      <OptionCard
                        key={option.value}
                        title={option.title}
                        description={fits ? option.description : `${option.description} ${hint}`}
                        selected={led.density === option.value}
                        onSelect={() => fits && answer({ ...answers, led: { ...led, density: option.value } })}
                        art={
                          <span className={fits ? "" : "opacity-40"}>
                            <LedDensityArt density={option.value} />
                          </span>
                        }
                        muted={!fits}
                        testId={`wizard-density-${option.value}`}
                      />
                    )
                  })}
                  {unknownCard(() => answer({ ...answers, led: { ...led, density: "unknown" } }), led.density === "unknown")}
                </div>
              )}

              {step === "led_length" && answers && (
                <div className="flex flex-col gap-4">
                  <p className="text-small-regular text-ui-fg-subtle">
                    Išmatuokite vietą, kur klijuosite juostą. Juosta parduodama metrais.
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Trumpiau"
                      onClick={() => setLengthDraft((value) => Math.max(LED_LENGTH_MIN_M, value - 1))}
                      className="h-10 w-10 rounded-md border border-ui-border-base text-large-semi"
                    >
                      −
                    </button>
                    <label className="flex items-center gap-2">
                      <input
                        type="number"
                        min={LED_LENGTH_MIN_M}
                        max={LED_LENGTH_MAX_M}
                        value={lengthDraft}
                        onChange={(event) => setLengthDraft(clampLength(Number(event.target.value)))}
                        className="w-20 rounded-md border border-ui-border-base px-3 py-2 text-center text-large-semi"
                        data-testid="wizard-length"
                      />
                      <span className="text-base-regular">m</span>
                    </label>
                    <button
                      type="button"
                      aria-label="Ilgiau"
                      onClick={() => setLengthDraft((value) => Math.min(LED_LENGTH_MAX_M, value + 1))}
                      className="h-10 w-10 rounded-md border border-ui-border-base text-large-semi"
                    >
                      +
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <NextButton onClick={() => answer({ ...answers, led: { ...led, lengthM: lengthDraft } })} />
                    <button
                      type="button"
                      onClick={() => answer({ ...answers, led: { ...led, lengthM: null } })}
                      className="rounded-md border border-dashed border-ui-border-base px-5 py-3 text-base-regular text-ui-fg-subtle"
                      data-testid="wizard-unknown"
                    >
                      Nežinau
                    </button>
                  </div>
                </div>
              )}

              {step === "led_control" && answers && (
                <div className="grid grid-cols-1 gap-3 small:grid-cols-3" role="radiogroup">
                  {CONTROL_OPTIONS.map((option) => (
                    <OptionCard
                      key={option.value}
                      title={option.title}
                      description={option.description}
                      selected={led.control === option.value}
                      onSelect={() => answer({ ...answers, led: { ...led, control: option.value } })}
                      testId={`wizard-control-${option.value}`}
                    />
                  ))}
                  {unknownCard(() => answer({ ...answers, led: { ...led, control: "unknown" } }), led.control === "unknown")}
                </div>
              )}

              {step === "placement" && answers && (
                <div className="grid grid-cols-1 gap-3 small:grid-cols-2" role="radiogroup">
                  {PLACEMENT_OPTIONS.map((option) => (
                    <OptionCard
                      key={option.value}
                      title={option.title}
                      description={option.description}
                      selected={answers.placement === option.value}
                      onSelect={() => answer({ ...answers, placement: option.value })}
                      testId={`wizard-placement-${option.value}`}
                    />
                  ))}
                  {unknownCard(() => answer({ ...answers, placement: "unknown" }), answers.placement === "unknown")}
                </div>
              )}

              {step === "owned" && answers && (
                <div className="flex flex-col gap-4">
                  <p className="text-small-regular text-ui-fg-subtle">
                    Pažymėkite, ką jau turite, kad nepirktumėte dar kartą. Jei nieko neturite, tiesiog spauskite „Toliau“.
                  </p>
                  <div className="grid grid-cols-1 gap-3 small:grid-cols-3">
                    {OWNED_OPTIONS.map((option) => (
                      <OptionCard
                        key={option.value}
                        multi
                        title={option.title}
                        description={option.description}
                        selected={answers.owned?.includes(option.value) ?? false}
                        onSelect={() => setAnswers({ ...answers, owned: toggle<OwnedItem>(answers.owned ?? [], option.value) })}
                        testId={`wizard-owned-${option.value}`}
                      />
                    ))}
                  </div>
                  {!showSummary && <NextButton onClick={() => answer(answers)} />}
                </div>
              )}

              {step === "result" && (
                <>
                  {isLoading && (
                    <p role="status" className="text-base-regular text-ui-fg-subtle" data-testid="wizard-loading">
                      Sudarome ir tikriname rinkinį…
                    </p>
                  )}
                  {requestError && (
                    <p role="alert" className="text-base-regular text-ui-fg-error" data-testid="wizard-error">
                      {requestError}
                    </p>
                  )}
                  {recommendation && !isLoading && (
                    <WizardResult
                      recommendation={recommendation}
                      productByVariant={productByVariant}
                      onAddToCart={addToCart}
                      isSaving={isSaving}
                      saveError={saveError}
                      onTryAlternative={tryAlternative}
                      onRestart={restart}
                    />
                  )}
                </>
              )}

              {stepIndex > 0 && !showSummary && (
                <button
                  type="button"
                  onClick={back}
                  className="self-start text-base-regular text-ui-fg-subtle underline-offset-4 hover:underline"
                  data-testid="wizard-back"
                >
                  ← Atgal
                </button>
              )}
            </div>
          </div>
          {showSummary && project && (
            <ProjectSummary
              projectTitle={project.title}
              onChangeProject={() => setStepIndex(0)}
              needs={summaryNeeds}
              onRemoveNeed={(id) => setNeeds(selectedNeeds.filter((need) => need !== id))}
              onClearNeeds={step === "needs" ? () => setNeeds([]) : undefined}
              answers={summaryAnswersFor(steps, answers)}
              onBack={back}
              {...summaryNext}
            />
          )}
        </div>
      </section>
    </div>
  )
}

function NextButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="self-start rounded-md bg-ui-button-inverted px-5 py-3 text-base-semi text-ui-fg-on-inverted hover:bg-ui-button-inverted-hover disabled:cursor-not-allowed disabled:opacity-50"
      data-testid="wizard-next"
    >
      Toliau
    </button>
  )
}

/** Ryšio klaida (fetch TypeError) – suprantamu tekstu; serverio klaidos tekstas rodomas toks, koks gautas. */
function requestErrorText(error: unknown): string {
  if (error instanceof TypeError) {
    return "Nepavyko susisiekti su serveriu. Patikrinkite ryšį ir bandykite dar kartą."
  }
  return error instanceof Error && error.message ? error.message : "Nepavyko sudaryti rinkinio"
}

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value]
}

function clampLength(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_LENGTH_M
  }
  return Math.min(LED_LENGTH_MAX_M, Math.max(LED_LENGTH_MIN_M, Math.round(value)))
}
