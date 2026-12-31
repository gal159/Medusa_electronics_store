import type { NeedId } from "../../wizard-types"

export type NeedVisual = {
  src: string
  width: number
  height: number
  /** Trumpas pavadinimas suvestinei „Mano projektas“. */
  short: string
}

/**
 * „Kito projekto“ funkcijos iliustracija ir trumpas pavadinimas pagal tikrą
 * poreikio id (backend `recommender/projects.ts`, `NEED_OPTIONS`). Pilnas
 * pavadinimas ir įspėjimas ateina iš API. Paveikslėliai iliustraciniai: prekę
 * parenka rekomendacijų variklis, ne šis žemėlapis. Identiški failai
 * naudojami iš `/vedlys/` ir `/home/`.
 */
const NEED_VISUALS: Record<NeedId, NeedVisual> = {
  weather: { src: "/vedlys/funkcijos/oras.webp", width: 392, height: 392, short: "Temperatūra, drėgmė ir slėgis" },
  climate: { src: "/vedlys/funkcijos/dregme.webp", width: 392, height: 392, short: "Temperatūra ir drėgmė" },
  water_temp: {
    src: "/vedlys/temperaturos-zondas.webp",
    width: 472,
    height: 444,
    short: "Skysčio ar lauko temperatūra",
  },
  distance: { src: "/vedlys/atstumo-matuoklis.webp", width: 472, height: 444, short: "Atstumas" },
  motion: { src: "/home/judesio-jutiklis.webp", width: 558, height: 480, short: "Judesys" },
  light: { src: "/vedlys/funkcijos/apsviestumas.webp", width: 392, height: 392, short: "Apšviestumas" },
  orientation: { src: "/vedlys/funkcijos/posvyris.webp", width: 392, height: 392, short: "Posvyris arba vibracija" },
  servo: { src: "/vedlys/servo-variklis.webp", width: 472, height: 444, short: "Svirties valdymas" },
  stepper: { src: "/vedlys/funkcijos/ratukas.webp", width: 392, height: 392, short: "Ratuko sukimas" },
  relay: { src: "/vedlys/funkcijos/rele.webp", width: 392, height: 392, short: "Žemos įtampos prietaiso valdymas" },
}

/** Naujas backend'o poreikis be iliustracijos vis tiek rodomas (be paveikslėlio). */
export function needVisualFor(needId: string): NeedVisual | undefined {
  return Object.hasOwn(NEED_VISUALS, needId) ? NEED_VISUALS[needId as NeedId] : undefined
}
