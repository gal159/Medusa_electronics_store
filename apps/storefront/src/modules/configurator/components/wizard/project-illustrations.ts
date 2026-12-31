import type { ProjectId } from "../../wizard-types"

export type ProjectIllustration = { src: string; width: number; height: number }

/**
 * Vedlio projekto kortelės iliustracija pagal projekto id (backend
 * `recommender/projects.ts`). Pavadinimai ir aprašai ateina iš API, čia tik
 * dekoratyvūs paveikslėliai. Raktai susieti pagal prasmę, ne pagal eilės
 * numerį; `Record<ProjectId, …>` kompiliuojant patikrina, kad nė vienas
 * žinomas projektas neliktų be iliustracijos. Identiški pradžios puslapio
 * failai naudojami iš `/home/`.
 */
const PROJECT_ILLUSTRATIONS: Record<ProjectId, ProjectIllustration> = {
  "weather-station": { src: "/vedlys/oru-stotele.webp", width: 472, height: 444 },
  "phone-thermometer": { src: "/vedlys/termometras-telefone.webp", width: 472, height: 444 },
  "water-thermometer": { src: "/vedlys/temperaturos-zondas.webp", width: 472, height: 444 },
  "distance-meter": { src: "/vedlys/atstumo-matuoklis.webp", width: 472, height: 444 },
  "motion-light": { src: "/home/judesio-jutiklis.webp", width: 558, height: 480 },
  "night-light": { src: "/vedlys/naktine-sviesa.webp", width: 472, height: 444 },
  "led-lighting": { src: "/home/led-juosta.webp", width: 569, height: 445 },
  "moving-mechanism": { src: "/vedlys/servo-variklis.webp", width: 472, height: 444 },
  custom: { src: "/vedlys/kitas-projektas.svg", width: 240, height: 240 },
}

/** Backend'as gali grąžinti naują projektą anksčiau nei atsiras jo paveikslėlis. */
export function illustrationFor(projectId: string): ProjectIllustration | undefined {
  return Object.hasOwn(PROJECT_ILLUSTRATIONS, projectId)
    ? PROJECT_ILLUSTRATIONS[projectId as ProjectId]
    : undefined
}
