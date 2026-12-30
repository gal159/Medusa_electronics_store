"use client"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { ArrowRightIcon, BulbIcon, CheckCircleIcon } from "@modules/common/icons/store-icons"

import {
  displayTitle,
  type ConfiguratorProduct,
  type RuleResult,
  type Severity,
  type ValidateKitResponse,
} from "../types"

/**
 * Patikros būsena: „empty“ – rinkinys tuščias; „pending“ – laukiama atsakymo
 * dabartinei sudėčiai (sena išvada nerodoma); „failed“ – užklausa nepavyko;
 * „ready“ – ataskaita atitinka būtent dabartinę sudėtį.
 */
export type ValidationStatus = "empty" | "pending" | "failed" | "ready"

type Props = {
  status: ValidationStatus
  validation: ValidateKitResponse | null
  error: string | null
  onRetry: () => void
  productByVariant: Map<string, ConfiguratorProduct>
  productByHandle: Map<string, ConfiguratorProduct>
  onAddByHandle: (handle: string) => void
  onReplaceVariant: (oldVariantId: string, newVariantId: string) => void
  /** „Ką pridėti toliau?“: tik navigacija į kategoriją, ne suderinamumo garantija. */
  nextStep?: { label: string; onClick: () => void } | null
}

const SEVERITY_STYLES: Record<Severity, { label: string; card: string; badge: string }> = {
  error: {
    label: "Klaida",
    card: "border-l-[#c0362c] bg-[#fff0ef]",
    badge: "bg-[#c0362c] text-white",
  },
  warning: {
    label: "Įspėjimas",
    card: "border-l-[#b7791f] bg-[#fff6dd]",
    badge: "bg-[#8a5a00] text-white",
  },
  info: {
    label: "Informacija",
    card: "border-l-[#2f6fb3] bg-[#eef5ff]",
    badge: "bg-[#2f6fb3] text-white",
  },
}

const smallButtonClass =
  "shrink-0 rounded-lg border border-[#121212] bg-white px-3 py-1.5 text-sm font-semibold hover:bg-[#121212] hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b]"

export default function ValidationPanel({
  status,
  validation,
  error,
  onRetry,
  productByVariant,
  productByHandle,
  onAddByHandle,
  onReplaceVariant,
  nextStep,
}: Props) {
  const results = validation?.report.results ?? []
  const blocking = results.filter((result) => result.severity !== "info")
  const infos = results.filter((result) => result.severity === "info")
  const cardProps = { productByVariant, productByHandle, onAddByHandle, onReplaceVariant }

  return (
    <section className="flex flex-col gap-4" aria-labelledby="validation-title" data-testid="validation-panel">
      <h2 id="validation-title" className="text-xl font-extrabold tracking-tight text-[#121212]">
        Suderinamumo patikra
      </h2>

      {/* Būsenos pranešimai skelbiami ekrano skaitytuvams */}
      <div aria-live="polite" className="flex flex-col gap-3">
        {status === "empty" && (
          <p className="text-[15px] text-[#3d3d3d]" data-testid="validation-empty">
            Pasirinkite pirmą komponentą arba pradėkite nuo šablono.
          </p>
        )}

        {status === "pending" && (
          <p
            className="flex items-center gap-2 rounded-[10px] bg-[#f4f4f4] p-3.5 text-[15px] text-[#3d3d3d]"
            data-testid="validation-pending"
          >
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#bbb] border-t-[#121212] motion-reduce:animate-none" aria-hidden />
            Tikriname suderinamumą…
          </p>
        )}

        {status === "failed" && (
          <div className="flex flex-col gap-2 rounded-[10px] bg-[#fff0ef] p-3.5 text-[#92231f]" data-testid="validation-failed">
            <p className="font-semibold">Patikros atlikti nepavyko</p>
            {error && <p className="text-sm">{error}</p>}
            <p className="text-sm">Rinkinį galite toliau redaguoti, bet į krepšelį jo įdėti negalima, kol patikra nepavyks.</p>
            <button type="button" onClick={onRetry} className={`${smallButtonClass} w-fit`} data-testid="validation-retry">
              Bandyti dar kartą
            </button>
          </div>
        )}

        {status === "ready" && validation && <Summary validation={validation} productByVariant={productByVariant} />}
      </div>

      {status === "ready" && validation && (
        <>
          {blocking.length > 0 && (
            <ul className="flex flex-col gap-3">
              {blocking.map((result, index) => (
                <ResultCard key={`${result.ruleId}-${index}`} result={result} {...cardProps} />
              ))}
            </ul>
          )}

          {infos.length > 0 && (
            <details className="group rounded-[10px] border border-[#dedede]" data-testid="validation-infos">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-[15px] font-semibold text-[#18477d] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#09823b] [&::-webkit-details-marker]:hidden">
                Informacija ({infos.length})
                <span className="text-sm font-normal text-[#5c5c5c] group-open:hidden">Rodyti</span>
                <span className="hidden text-sm font-normal text-[#5c5c5c] group-open:inline">Suskleisti</span>
              </summary>
              <ul className="flex flex-col gap-3 px-3 pb-3">
                {infos.map((result, index) => (
                  <ResultCard key={`${result.ruleId}-${index}`} result={result} {...cardProps} />
                ))}
              </ul>
            </details>
          )}

          {nextStep && (
            <div className="flex flex-wrap items-center justify-between gap-2" data-testid="next-step">
              <p className="flex items-center gap-2 text-[15px] font-semibold text-[#121212]">
                <BulbIcon className="h-5 w-5" />
                Ką pridėti toliau?
              </p>
              <button
                type="button"
                onClick={nextStep.onClick}
                className="inline-flex items-center gap-1.5 text-[15px] underline underline-offset-4 hover:text-[#09823b] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b]"
              >
                {nextStep.label}
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function Summary({
  validation,
  productByVariant,
}: {
  validation: ValidateKitResponse
  productByVariant: Map<string, ConfiguratorProduct>
}) {
  const { summary } = validation.report
  const unspecified = validation.unspecified_variant_ids.map((variantId) => {
    const product = productByVariant.get(variantId)
    return product ? displayTitle(product) : variantId
  })
  const tone = summary.errors > 0 ? "error" : summary.warnings > 0 ? "warning" : "ok"
  const headline =
    tone === "error"
      ? `Rasta klaidų: ${summary.errors}`
      : tone === "warning"
        ? "Klaidų nerasta, bet yra įspėjimų"
        : "Klaidų nerasta"
  const toneClass = {
    error: "bg-[#fff0ef] text-[#92231f]",
    warning: "bg-[#fff6dd] text-[#754700]",
    ok: "bg-[#e2f8e9] text-[#125f31]",
  }[tone]

  return (
    <div className={`flex flex-col gap-1 rounded-[10px] p-3.5 ${toneClass}`} data-testid="validation-summary" data-tone={tone}>
      <p className="flex items-center gap-2 text-[17px] font-bold">
        {tone === "ok" && <CheckCircleIcon className="h-6 w-6" />}
        {headline}
      </p>
      <p className="text-sm">
        Klaidų: {summary.errors}, įspėjimų: {summary.warnings}, informacijos: {summary.infos}.
      </p>
      {unspecified.length > 0 && (
        <p className="text-sm" data-testid="validation-unspecified">
          Neįvertinta (nėra techninės specifikacijos): {unspecified.join(", ")}. Šių prekių suderinamumas
          netikrintas.
        </p>
      )}
    </div>
  )
}

function ResultCard({
  result,
  productByVariant,
  productByHandle,
  onAddByHandle,
  onReplaceVariant,
}: {
  result: RuleResult
  productByVariant: Map<string, ConfiguratorProduct>
  productByHandle: Map<string, ConfiguratorProduct>
  onAddByHandle: (handle: string) => void
  onReplaceVariant: (oldVariantId: string, newVariantId: string) => void
}) {
  const style = SEVERITY_STYLES[result.severity]
  const suggestedProduct = result.suggestion?.productHandle
    ? productByHandle.get(result.suggestion.productHandle)
    : undefined
  // Pasiūlymas pakeisti rinkinio eilutę: kitu tos pačios prekės variantu (6 A → 10 A)
  // arba kita preke (pvz., vienos spalvos juostai Uno → dimeris)
  const replacement = result.suggestion?.replaceItemId
    ? {
        from: result.suggestion.replaceItemId,
        to: result.suggestion.replaceWithVariantId
          ? productByVariant.get(result.suggestion.replaceWithVariantId)
          : suggestedProduct,
      }
    : null
  const involved = result.involvedItemIds
    .map((variantId) => {
      const product = productByVariant.get(variantId)
      return product ? displayTitle(product) : undefined
    })
    .filter((title): title is string => Boolean(title))

  return (
    <li
      className={`flex flex-col gap-2 rounded-[10px] border-l-4 p-3 [overflow-wrap:anywhere] ${style.card}`}
      data-testid={`result-${result.ruleId}`}
    >
      <div className="flex flex-wrap items-start gap-2">
        <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold ${style.badge}`}>
          {result.ruleId} · {style.label}
        </span>
        <p className="min-w-0 flex-1 text-[15px] font-semibold text-[#121212]">{result.message}</p>
      </div>
      <p className="text-sm text-[#3d3d3d]">{result.explanation}</p>
      {involved.length > 0 && <p className="text-xs text-[#5c5c5c]">Susiję: {involved.join(", ")}</p>}
      {result.suggestion && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-2">
          <p className="min-w-0 flex-1 text-sm text-[#121212]">{result.suggestion.text}</p>
          {replacement?.to && (
            <button
              type="button"
              onClick={() => onReplaceVariant(replacement.from, replacement.to!.variantId)}
              className={smallButtonClass}
              data-testid="apply-replacement"
            >
              Pakeisti
            </button>
          )}
          {!replacement?.to && suggestedProduct && (
            <button
              type="button"
              onClick={() => onAddByHandle(suggestedProduct.handle)}
              className={smallButtonClass}
              data-testid="apply-suggestion"
            >
              Pridėti
            </button>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {result.source && (
          <a
            href={result.source}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-[#18477d] underline underline-offset-2 hover:text-[#121212]"
          >
            Šaltinis (datasheet)
          </a>
        )}
        {result.suggestion?.productHandle && suggestedProduct && (
          <LocalizedClientLink
            href={`/products/${suggestedProduct.handle}`}
            className="text-xs text-[#5c5c5c] underline underline-offset-2 hover:text-[#121212]"
          >
            Apie siūlomą komponentą
          </LocalizedClientLink>
        )}
      </div>
    </li>
  )
}
