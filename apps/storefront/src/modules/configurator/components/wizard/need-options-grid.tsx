import Image from "next/image"

import type { NeedId, NeedOption } from "../../wizard-types"
import { needVisualFor } from "./need-illustrations"
import styles from "./wizard.module.css"

type Props = {
  options: NeedOption[]
  selected: NeedId[]
  onToggle: (id: NeedId) => void
}

/**
 * „Ką įrenginys turi daryti?“ – kelių pasirinkimų kortelės. Kiekviena kortelė
 * yra `<label>` su žymimuoju langeliu, todėl paspaudimas bet kur kortelėje
 * langelio būseną pakeičia vieną kartą, o tarpo klavišas veikia natūraliai.
 */
export default function NeedOptionsGrid({ options, selected, onToggle }: Props) {
  const warnings = options.flatMap((option) => (option.warning ? [option.warning] : []))
  return (
    <>
      <fieldset className={styles.needGrid}>
        <legend className="sr-only">Įrenginio funkcijos</legend>
        {options.map((option) => {
          const visual = needVisualFor(option.id)
          const checked = selected.includes(option.id)
          return (
            <label key={option.id} className={styles.needTile} data-testid={`wizard-need-${option.id}`}>
              {visual ? (
                <Image className={styles.needImage} src={visual.src} alt="" width={visual.width} height={visual.height} />
              ) : (
                <span className={styles.needImage} aria-hidden="true" />
              )}
              <span className={styles.needLabel}>{option.label}</span>
              <input
                type="checkbox"
                className={styles.needCheckbox}
                checked={checked}
                onChange={() => onToggle(option.id)}
              />
            </label>
          )
        })}
      </fieldset>
      {warnings.map((warning) => (
        <p key={warning} className={styles.needNote}>
          <span aria-hidden="true">ⓘ</span> {warning}
        </p>
      ))}
    </>
  )
}
