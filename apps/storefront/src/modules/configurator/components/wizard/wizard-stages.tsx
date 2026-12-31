import type { WizardStage } from "./steps"
import styles from "./wizard.module.css"

const STAGES: ReadonlyArray<{ id: WizardStage; label: string }> = [
  { id: "project", label: "Projektas" },
  { id: "questions", label: "Klausimai" },
  { id: "result", label: "Jūsų rinkinys" },
]

/** Trijų etapų eigos juosta; aktyvus etapas pažymimas `aria-current="step"`. */
export default function WizardStages({ stage }: { stage: WizardStage }) {
  const activeIndex = STAGES.findIndex((entry) => entry.id === stage)
  return (
    <ol className={styles.stages} aria-label="Rinkinio sudarymo etapai" data-testid="wizard-stages">
      {STAGES.map(({ id, label }, index) => {
        const done = index < activeIndex
        return (
          <li
            key={id}
            aria-current={id === stage ? "step" : undefined}
            data-done={done}
            data-testid={`wizard-stage-${id}`}
          >
            <span className={styles.stageMarker} aria-hidden="true">
              {done ? "✓" : index + 1}
            </span>
            {label}
            {done && <span className="sr-only"> (atlikta)</span>}
          </li>
        )
      })}
    </ol>
  )
}
