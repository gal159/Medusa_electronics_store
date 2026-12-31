"use client"

import { useRef } from "react"

import { ArrowRightIcon, BulbIcon } from "@modules/common/icons/store-icons"

import type { SummaryAnswer } from "./steps"
import styles from "./wizard.module.css"

export type SummaryNeed = { id: string; label: string }

type Props = {
  projectTitle: string
  onChangeProject: () => void
  /** Pasirinktos funkcijos, išvestos iš vedlio atsakymų. */
  needs: SummaryNeed[]
  onRemoveNeed: (id: string) => void
  /** Rodomas tik funkcijų klausime: išvalo šio klausimo pasirinkimus. */
  onClearNeeds?: () => void
  /** Kiti jau duoti šios šakos atsakymai (tik tie, kurių klausimai yra sekoje). */
  answers: SummaryAnswer[]
  /** Žingsniai su aiškiu „Toliau“ (kelių pasirinkimų); kitur atsakymas pats perkelia toliau. */
  onNext?: () => void
  nextDisabled?: boolean
  onBack: () => void
}

/**
 * „Mano projektas“: suvestinė be savos būsenos. Viską gauna iš vedlio, todėl
 * kryželis ar „Išvalyti“ keičia tik vedlio atsakymus, ne krepšelį.
 */
export default function ProjectSummary({
  projectTitle,
  onChangeProject,
  needs,
  onRemoveNeed,
  onClearNeeds,
  answers,
  onNext,
  nextDisabled,
  onBack,
}: Props) {
  const panelRef = useRef<HTMLElement>(null)

  /** Po pašalinimo fokusas – į kitą (ar ankstesnę) eilutę, o jei nieko nebeliko – į antraštę. */
  const focusAfterRemoval = (index: number) => {
    requestAnimationFrame(() => {
      const buttons = panelRef.current?.querySelectorAll<HTMLButtonElement>("[data-remove-need]")
      const target = buttons?.[Math.min(index, buttons.length - 1)]
      ;(target ?? panelRef.current?.querySelector<HTMLElement>("[data-needs-heading]"))?.focus()
    })
  }

  const remove = (id: string, index: number) => {
    onRemoveNeed(id)
    focusAfterRemoval(index)
  }

  const clear = () => {
    onClearNeeds?.()
    focusAfterRemoval(0)
  }

  return (
    <aside ref={panelRef} className={styles.summary} aria-labelledby="wizard-summary-title" data-testid="wizard-summary">
      <h3 id="wizard-summary-title" className={styles.summaryTitle}>
        Mano projektas
      </h3>
      <div className={styles.summaryProject}>
        <span>{projectTitle}</span>
        <button type="button" className={styles.summaryLink} onClick={onChangeProject} data-testid="wizard-change-project">
          Keisti
        </button>
      </div>

      <h4 className={styles.summaryHeading} tabIndex={-1} data-needs-heading aria-live="polite" data-testid="wizard-summary-count">
        Pasirinktos funkcijos ({needs.length})
      </h4>
      {needs.length === 0 ? (
        <p className={styles.summaryHint}>Pasirinkite bent vieną funkciją, kad galėtumėte tęsti.</p>
      ) : (
        <ul className={styles.summaryList}>
          {needs.map((need, index) => (
            <li key={need.id} data-testid={`wizard-summary-need-${need.id}`}>
              <span className={styles.summaryCheck} aria-hidden="true">
                ✓
              </span>
              <span className={styles.summaryText}>{need.label}</span>
              <button
                type="button"
                className={styles.summaryRemove}
                aria-label={`Pašalinti: ${need.label}`}
                onClick={() => remove(need.id, index)}
                data-remove-need
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {onClearNeeds && needs.length > 0 && (
        <button type="button" className={styles.summaryLink} onClick={clear} data-testid="wizard-clear-needs">
          Išvalyti pasirinkimus
        </button>
      )}

      {answers.length > 0 && (
        <dl className={styles.summaryAnswers} data-testid="wizard-summary-answers">
          {answers.map((answer) => (
            <div key={answer.id}>
              <dt>{answer.label}</dt>
              <dd>{answer.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <p className={styles.summaryTip}>
        <BulbIcon className={styles.summaryTipIcon} aria-hidden="true" />
        Pagal jūsų atsakymus parinksime tinkamus komponentus.
      </p>
      {onNext && (
        <button
          type="button"
          className={styles.summaryNext}
          onClick={onNext}
          disabled={nextDisabled}
          data-testid="wizard-next"
        >
          Toliau <ArrowRightIcon className={styles.summaryNextIcon} aria-hidden="true" />
        </button>
      )}
      <button type="button" className={`${styles.summaryLink} ${styles.summaryBack}`} onClick={onBack} data-testid="wizard-back">
        ← Atgal
      </button>
    </aside>
  )
}
