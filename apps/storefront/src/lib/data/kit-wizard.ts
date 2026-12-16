"use server"

import { sdk } from "@lib/config"
import medusaError from "@lib/util/medusa-error"
import type { Recommendation, WizardAnswers, WizardData } from "@modules/configurator/wizard-types"

import { getAuthHeaders, getCatalogCacheOptions } from "./cookies"

/** Vedlio klausimų duomenys (GET /store/kit-wizard). */
export async function getKitWizard(): Promise<WizardData> {
  const headers = { ...(await getAuthHeaders()) }
  return sdk.client
    .fetch<WizardData>("/store/kit-wizard", {
      method: "GET",
      headers,
      next: await getCatalogCacheOptions("kit-wizard"),
      cache: "force-cache",
    })
    .catch(medusaError)
}

/** Siūlomas rinkinys pagal atsakymus. Nieko neišsaugo. */
export async function recommendKit(answers: WizardAnswers): Promise<Recommendation> {
  const headers = { ...(await getAuthHeaders()) }
  return sdk.client
    .fetch<{ recommendation: Recommendation }>("/store/kit-wizard/recommend", {
      method: "POST",
      body: answers,
      headers,
      cache: "no-store",
    })
    .then(({ recommendation }) => recommendation)
    .catch(medusaError)
}
