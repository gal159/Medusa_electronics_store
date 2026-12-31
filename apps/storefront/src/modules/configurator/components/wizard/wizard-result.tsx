"use client"

import { convertToLocale } from "@lib/util/money"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"

import { displayTitle, type ConfiguratorProduct, type Severity } from "../../types"
import type { Recommendation, WizardAnswers } from "../../wizard-types"

type Props = {
  recommendation: Recommendation
  productByVariant: Map<string, ConfiguratorProduct>
  onAddToCart: () => void
  isSaving: boolean
  saveError: string | null
  onTryAlternative: (answers: WizardAnswers) => void
  onRestart: () => void
}

const SEVERITY_LABEL: Record<Severity, string> = {
  error: "Klaida",
  warning: "Įspėjimas",
  info: "Informacija",
}

/** Konfigūratoriaus nuoroda su pradiniu rinkiniu: ?kit=variantas:kiekis,… */
export function configuratorHref(items: Recommendation["items"]): string {
  const kit = items.map((item) => `${item.variantId}:${item.quantity}`).join(",")
  return `/configurator?kit=${encodeURIComponent(kit)}`
}

export default function WizardResult({
  recommendation,
  productByVariant,
  onAddToCart,
  isSaving,
  saveError,
  onTryAlternative,
  onRestart,
}: Props) {
  const { status, items, report, assumed, unmet, extraRequirements, alternatives } = recommendation
  const total = items.reduce(
    (sum, item) => sum + (productByVariant.get(item.variantId)?.priceAmount ?? 0) * item.quantity,
    0
  )
  const currencyCode = productByVariant.values().next().value?.currencyCode ?? "eur"
  const canOrder = items.length > 0 && Boolean(report?.isOrderable)

  return (
    <div className="flex flex-col gap-6" data-testid="wizard-result" data-status={status}>
      <header className="flex flex-col gap-1">
        <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-ui-fg-base small:text-[34px]">
          {status === "complete" && "Jūsų rinkinys paruoštas"}
          {status === "partial" && "Rinkinys be vienos dalies"}
          {status === "none" && "Tokio rinkinio sudaryti nepavyko"}
        </h2>
        {status !== "none" && (
          <p className="text-base-regular text-ui-fg-subtle">
            Visos dalys patikrintos: jos tinka viena kitai ir veiks kartu.
          </p>
        )}
      </header>

      {unmet.length > 0 && (
        <section className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4" data-testid="wizard-unmet">
          {unmet.map((entry) => (
            <p key={entry.text} className="text-base-regular text-ui-fg-base">
              {entry.text}
            </p>
          ))}
          {alternatives.length > 0 && (
            <div className="mt-3 flex flex-col gap-2">
              <p className="text-small-regular text-ui-fg-subtle">Galime pasiūlyti:</p>
              <div className="flex flex-wrap gap-2">
                {alternatives.map((alternative) => (
                  <button
                    key={alternative.label}
                    type="button"
                    onClick={() => onTryAlternative(alternative.answers)}
                    className="rounded-md border border-ui-border-base bg-ui-bg-base px-3 py-2 text-small-semi hover:bg-ui-bg-base-hover"
                    data-testid="wizard-alternative"
                  >
                    {alternative.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {items.length > 0 && (
        <ul className="flex flex-col divide-y divide-ui-border-base rounded-lg border border-ui-border-base" data-testid="wizard-items">
          {items.map((item) => {
            const product = productByVariant.get(item.variantId)
            return (
              <li key={item.variantId} className="flex gap-4 p-4" data-testid="wizard-item" data-handle={item.handle}>
                <Thumbnail thumbnail={product?.thumbnail} size="square" className="!w-16 shrink-0 !p-1" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base-semi text-ui-fg-base">
                      {product ? displayTitle(product) : item.title}
                      {item.quantity > 1 && <span className="text-ui-fg-subtle"> × {item.quantity}</span>}
                    </span>
                    {product?.priceAmount != null && (
                      <span className="text-small-regular text-ui-fg-subtle">
                        {convertToLocale({ amount: product.priceAmount * item.quantity, currency_code: product.currencyCode })}
                      </span>
                    )}
                  </div>
                  <p className="text-small-regular text-ui-fg-subtle">{item.reason}</p>
                  {item.addedByRule && (
                    <span className="self-start rounded bg-ui-tag-blue-bg px-2 py-0.5 text-xsmall-regular text-ui-tag-blue-text">
                      Pridėta po suderinamumo patikros
                    </span>
                  )}
                </div>
              </li>
            )
          })}
          <li className="flex items-center justify-between p-4">
            <span className="text-base-regular text-ui-fg-subtle">Iš viso</span>
            <span className="text-large-semi" data-testid="wizard-total">
              {convertToLocale({ amount: total, currency_code: currencyCode })}
            </span>
          </li>
        </ul>
      )}

      {assumed.length > 0 && (
        <section className="flex flex-col gap-2" data-testid="wizard-assumed">
          <h3 className="text-base-semi text-ui-fg-base">Ką parinkome už jus</h3>
          <ul className="list-disc pl-5 text-small-regular text-ui-fg-subtle">
            {assumed.map((entry) => (
              <li key={entry.question}>{entry.text}</li>
            ))}
          </ul>
        </section>
      )}

      {extraRequirements.length > 0 && items.length > 0 && (
        <section className="flex flex-col gap-2" data-testid="wizard-extras">
          <h3 className="text-base-semi text-ui-fg-base">Ką dar reikės</h3>
          <ul className="list-disc pl-5 text-small-regular text-ui-fg-subtle">
            {extraRequirements.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>
      )}

      {report && report.results.length > 0 && (
        <details className="rounded-lg border border-ui-border-base p-4">
          <summary className="cursor-pointer text-small-semi text-ui-fg-base">Techninė patikra</summary>
          <ul className="mt-3 flex flex-col gap-2">
            {report.results.map((result, index) => (
              <li key={`${result.ruleId}-${index}`} className="text-small-regular text-ui-fg-subtle">
                <span className="text-ui-fg-base">
                  {result.ruleId} · {SEVERITY_LABEL[result.severity]}:
                </span>{" "}
                {result.message}
              </li>
            ))}
          </ul>
        </details>
      )}
      {unmet.some((entry) => entry.technical) && (
        <details className="rounded-lg border border-ui-border-base p-4">
          <summary className="cursor-pointer text-small-semi text-ui-fg-base">Techninė priežastis</summary>
          <p className="mt-3 text-small-regular text-ui-fg-subtle">
            {unmet.map((entry) => entry.technical).filter(Boolean).join(" ")}
          </p>
        </details>
      )}

      <div className="flex flex-col gap-3 small:flex-row">
        {items.length > 0 && (
          <button
            type="button"
            onClick={onAddToCart}
            disabled={!canOrder || isSaving}
            className="rounded-md bg-ui-button-inverted px-5 py-3 text-base-semi text-ui-fg-on-inverted hover:bg-ui-button-inverted-hover disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="wizard-add-to-cart"
          >
            {isSaving ? "Dedama į krepšelį…" : "Į krepšelį"}
          </button>
        )}
        {items.length > 0 && (
          <LocalizedClientLink
            href={configuratorHref(items)}
            className="rounded-md border border-ui-border-base px-5 py-3 text-center text-base-semi text-ui-fg-base hover:bg-ui-bg-subtle"
            data-testid="wizard-edit"
          >
            Noriu pakeisti
          </LocalizedClientLink>
        )}
        <button
          type="button"
          onClick={onRestart}
          className="px-5 py-3 text-base-regular text-ui-fg-subtle underline-offset-4 hover:underline"
        >
          Pradėti iš naujo
        </button>
      </div>
      {saveError && <p className="text-small-regular text-ui-fg-error">{saveError}</p>}
    </div>
  )
}
