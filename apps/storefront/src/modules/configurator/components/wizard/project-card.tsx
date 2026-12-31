import Image from "next/image"

import { ArrowRightIcon } from "@modules/common/icons/store-icons"

import type { ProjectIdea } from "../../wizard-types"
import { illustrationFor } from "./project-illustrations"
import styles from "./wizard.module.css"

type Props = {
  idea: ProjectIdea
  /** Projektas pasirinktas anksčiau, o naudotojas grįžo atgal. */
  current: boolean
  /** Pirmos eilės paveikslėliai matomi iškart, todėl kraunami be atidėjimo. */
  eager: boolean
  onPick: () => void
}

/**
 * Projekto kortelė: visa kortelė yra vienas mygtukas. Paveikslėlis
 * dekoratyvus (`alt=""`), pavadinimas ir aprašas lieka tekstu.
 */
export default function ProjectCard({ idea, current, eager, onPick }: Props) {
  const illustration = illustrationFor(idea.id)
  return (
    <button
      type="button"
      className={styles.card}
      onClick={onPick}
      data-current={current}
      data-testid={`wizard-project-${idea.id}`}
    >
      <span className={styles.cardCopy}>
        <span className={styles.cardTitle}>{idea.title}</span>
        <span>{idea.description}</span>
        {current && <span className={styles.cardCurrent}>Pasirinkta anksčiau</span>}
        <ArrowRightIcon className={styles.cardArrow} />
      </span>
      {illustration ? (
        <Image
          className={styles.cardImage}
          src={illustration.src}
          alt=""
          width={illustration.width}
          height={illustration.height}
          loading={eager ? "eager" : "lazy"}
          sizes="(max-width: 710px) 38vw, (max-width: 1080px) 22vw, 220px"
        />
      ) : (
        <span className={styles.cardImage} aria-hidden="true" />
      )}
    </button>
  )
}
