import Image from "next/image"

import { ArrowRightIcon } from "@modules/common/icons/store-icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { WIZARD_PROJECT_PARAM, type ProjectId } from "@modules/configurator/wizard-types"

import styles from "../home.module.css"

type ProjectCard = {
  /** Vedlio projekto id (backend `recommender/projects.ts`). */
  projectId: ProjectId
  lines: [string, string]
  image: { src: string; width: number; height: number; className: string }
}

const PROJECT_CARDS: ProjectCard[] = [
  {
    projectId: "led-lighting",
    lines: ["LED", "apšvietimas"],
    image: { src: "/home/led-juosta.webp", width: 569, height: 445, className: styles.led },
  },
  {
    projectId: "weather-station",
    lines: ["Orų", "stotelė"],
    image: { src: "/home/oru-stotele.webp", width: 600, height: 520, className: styles.weather },
  },
  {
    projectId: "motion-light",
    lines: ["Judesio", "jutiklis"],
    image: { src: "/home/judesio-jutiklis.webp", width: 558, height: 480, className: styles.motion },
  },
]

/**
 * „Ką norite sukurti?“: kortelė atveria vedlį iškart su pasirinktu projektu
 * (`?projektas=`), „Visi projektai“ – vedlio projekto pasirinkimą.
 */
const ProjectCards = () => {
  return (
    <section className={`${styles.wrap} ${styles.projects}`} aria-labelledby="projects-title">
      <div className={styles.projectsHead}>
        <h2 id="projects-title" className={styles.projectsTitle}>
          Ką norite sukurti?
        </h2>
        <LocalizedClientLink
          href="/configurator/vedlys"
          className={`${styles.more} ${styles.projectsMore}`}
          data-testid="home-all-projects-link"
        >
          Visi projektai <ArrowRightIcon className={styles.icon} />
        </LocalizedClientLink>
      </div>
      <ul className={styles.grid}>
        {PROJECT_CARDS.map(({ projectId, lines, image }) => (
          <li key={projectId}>
            <LocalizedClientLink
              href={`/configurator/vedlys?${WIZARD_PROJECT_PARAM}=${projectId}`}
              className={styles.card}
              data-testid={`home-project-${projectId}`}
            >
              <Image
                className={`${styles.cardImage} ${image.className}`}
                src={image.src}
                alt=""
                width={image.width}
                height={image.height}
              />
              <span>
                {lines[0]}
                <br />
                {lines[1]}
              </span>
              <ArrowRightIcon className={styles.icon} />
            </LocalizedClientLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default ProjectCards
