"use client"

import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react"

import { saveKitAndAddToCart, validateKit } from "@lib/data/kits"
import { notifyCartUpdated } from "@lib/util/cart-events"
import { convertToLocale } from "@lib/util/money"

import ComponentPicker from "../components/component-picker"
import HowValidationWorks from "../components/how-validation-works"
import KitSummary from "../components/kit-summary"
import PresetPanel from "../components/preset-panel"
import ValidationPanel, { type ValidationStatus } from "../components/validation-panel"
import type {
  ConfiguratorCategory,
  ConfiguratorProduct,
  KitPreset,
  ValidateKitResponse,
} from "../types"

type Props = {
  products: ConfiguratorProduct[]
  categories: ConfiguratorCategory[]
  presets: KitPreset[]
  countryCode: string
  /** Pradinis rinkinys (pvz., iš vedlio per `?kit=`). */
  initialSelection?: Selection
}

/** Kiek laukti po paskutinio pakeitimo prieš siunčiant patikrą (ms). */
const VALIDATE_DEBOUNCE_MS = 350

export type Selection = Record<string, number>

/** Patikros atsakymas kartu su sudėtimi, kuriai jis gautas. */
type KeyedValidation = { key: string; response: ValidateKitResponse }
type KeyedError = { key: string; message: string }

/**
 * Konfigūratorius: kairėje komponentai pagal kategorijas, dešinėje „Mano
 * rinkinys“ su gyva patikra. Patikra vykdoma backend'e (POST /store/kits/validate)
 * po kiekvieno pakeitimo su debounce. Kiekvienas atsakymas pažymimas sudėties
 * raktu, todėl rodoma ir išsaugoti leidžiama tik su dabartinės sudėties išvada.
 */
export default function ConfiguratorTemplate({
  products,
  categories,
  presets,
  countryCode,
  initialSelection = {},
}: Props) {
  const router = useRouter()
  const [selection, setSelection] = useState<Selection>(initialSelection)
  const [validation, setValidation] = useState<KeyedValidation | null>(null)
  const [validationError, setValidationError] = useState<KeyedError | null>(null)
  const [retryToken, setRetryToken] = useState(0)
  const [kitName, setKitName] = useState("Mano rinkinys")
  const [isSaving, startSaving] = useTransition()
  const [saveError, setSaveError] = useState<string | null>(null)
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(
    categories.find((category) => category.specCategory === "mcu_board")?.id ?? categories[0]?.id ?? null
  )
  const requestCounter = useRef(0)

  const productByVariant = useMemo(
    () => new Map(products.map((product) => [product.variantId, product])),
    [products]
  )
  // Pagal handle – pirmasis (pigiausias) prekės variantas; Map išlaiko pirmą reikšmę, nes sąrašas apverstas
  const productByHandle = useMemo(
    () => new Map([...products].reverse().map((product) => [product.handle, product])),
    [products]
  )

  const items = useMemo(
    () =>
      Object.entries(selection)
        .filter(([, quantity]) => quantity > 0)
        .map(([variant_id, quantity]) => ({ variant_id, quantity })),
    [selection]
  )
  // Sudėties raktas: atsakymas tinka tik tai pačiai sudėčiai (variantai + kiekiai)
  const itemsKey = useMemo(
    () =>
      items
        .map((item) => `${item.variant_id}:${item.quantity}`)
        .sort()
        .join(","),
    [items]
  )

  useEffect(() => {
    const requestId = ++requestCounter.current
    if (!items.length) {
      return
    }

    const timer = setTimeout(() => {
      validateKit(items)
        .then((response) => {
          // Atmetame pasenusius atsakymus, jei naudotojas spėjo pakeisti rinkinį
          if (requestId === requestCounter.current) {
            setValidation({ key: itemsKey, response })
            setValidationError(null)
          }
        })
        .catch((error: Error) => {
          if (requestId === requestCounter.current) {
            setValidationError({ key: itemsKey, message: error.message })
          }
        })
    }, VALIDATE_DEBOUNCE_MS)

    return () => clearTimeout(timer)
    // `items` keičiasi kartu su `itemsKey`; retryToken leidžia pakartoti tą pačią patikrą
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, retryToken])

  const status: ValidationStatus = !items.length
    ? "empty"
    : validationError?.key === itemsKey
      ? "failed"
      : validation?.key === itemsKey
        ? "ready"
        : "pending"
  const currentValidation = status === "ready" ? validation!.response : null

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    setSelection((current) => {
      const next = { ...current }
      if (quantity <= 0) {
        delete next[variantId]
      } else {
        next[variantId] = Math.min(quantity, 100)
      }
      return next
    })
  }, [])

  const addByHandle = useCallback(
    (handle: string) => {
      const product = productByHandle.get(handle)
      if (product) {
        setQuantity(product.variantId, (selection[product.variantId] ?? 0) + 1)
      }
    },
    [productByHandle, selection, setQuantity]
  )

  /**
   * Šablono taikymas: rinkinys pakeičiamas pozicijų numatytaisiais. Varianto
   * pavadinimas (pvz., „6 A“) išsprendžiamas pagal katalogą; jei jo nėra,
   * imamas pirmasis prekės variantas.
   */
  const applyPreset = useCallback(
    (preset: KitPreset) => {
      const next: Selection = {}
      for (const slot of preset.slots) {
        if (!slot.default) {
          continue
        }
        const { handle, variantTitle, quantity } = slot.default
        const variants = products.filter((product) => product.handle === handle)
        const variant =
          variants.find((candidate) => variantTitle && candidate.variantTitle === variantTitle) ??
          variants[0]
        if (variant) {
          next[variant.variantId] = quantity ?? 1
        }
      }
      setSelection(next)
    },
    [products]
  )

  /** Šablono pozicijos prekės keitimas: išimami visi pozicijos variantai, įdedamas naujas. */
  const setSlotItem = useCallback(
    (removeVariantIds: string[], variantId: string | null, quantity: number) => {
      setSelection((current) => {
        const next = { ...current }
        for (const id of removeVariantIds) {
          delete next[id]
        }
        if (variantId) {
          next[variantId] = quantity
        }
        return next
      })
    },
    []
  )

  /** Varianto pakeitimas (pvz., 6 A → 10 A) išlaikant kiekį. */
  const replaceVariant = useCallback((oldVariantId: string, newVariantId: string) => {
    setSelection((current) => {
      if (oldVariantId === newVariantId) {
        return current
      }
      const next = { ...current }
      const quantity = next[oldVariantId] ?? 1
      delete next[oldVariantId]
      next[newVariantId] = (next[newVariantId] ?? 0) + quantity
      return next
    })
  }, [])

  const handleSave = () => {
    if (status !== "ready" || !currentValidation?.report.isOrderable) {
      return
    }
    setSaveError(null)
    startSaving(async () => {
      try {
        await saveKitAndAddToCart({ name: kitName.trim() || "Mano rinkinys", items, countryCode })
        notifyCartUpdated()
        router.push(`/${countryCode}/cart`)
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "Nepavyko įdėti rinkinio į krepšelį")
      }
    })
  }

  const totalAmount = items.reduce((sum, item) => {
    const product = productByVariant.get(item.variant_id)
    return sum + (product?.priceAmount ?? 0) * item.quantity
  }, 0)
  const currencyCode = products[0]?.currencyCode ?? "eur"
  const formattedTotal = convertToLocale({ amount: totalAmount, currency_code: currencyCode })
  const errorCount = currentValidation?.report.summary.errors ?? 0
  const canSave = status === "ready" && Boolean(currentValidation?.report.isOrderable) && !isSaving

  const saveBlockedReason =
    status === "pending"
      ? "Palaukite, kol baigsis patikra."
      : status === "failed"
        ? "Patikra nepavyko, todėl išsaugoti negalima."
        : status === "ready" && !currentValidation?.report.isOrderable
          ? "Rinkinyje yra suderinamumo klaidų. Ištaisykite jas, kad galėtumėte užsisakyti."
          : null

  // „Ką pridėti toliau?“: tik kai rinkinyje yra plokštė, klaidų nėra ir yra jutiklių kategorija
  const mcuCategoryIds = new Set(
    categories.filter((category) => category.specCategory === "mcu_board").map((category) => category.id)
  )
  const sensorCategory = categories.find(
    (category) => category.specCategory === "sensor" || category.handle === "jutikliai"
  )
  const hasBoard = items.some((item) =>
    productByVariant.get(item.variant_id)?.categoryIds.some((id) => mcuCategoryIds.has(id))
  )
  const nextStep =
    status === "ready" && errorCount === 0 && hasBoard && sensorCategory
      ? {
          label: "Peržiūrėti jutiklius",
          onClick: () => {
            setActiveCategoryId(sensorCategory.id)
            document.getElementById("komponentai")?.scrollIntoView({ behavior: "smooth", block: "start" })
          },
        }
      : null

  return (
    <div
      className="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-8 text-[#121212] xsmall:px-6 small:pb-12"
      data-testid="configurator"
    >
      <div className="mb-7 flex flex-col gap-3 small:flex-row small:items-end small:justify-between">
        <div>
          <h1 className="text-[32px] font-extrabold leading-tight tracking-tight small:text-[44px]">
            Rinkinio konfigūratorius
          </h1>
          <p className="mt-1 text-[17px] text-[#3d3d3d] small:text-lg">
            Pasirinkite komponentus. Suderinamumą tikriname po kiekvieno pakeitimo.
          </p>
        </div>
        <HowValidationWorks />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 small:grid-cols-[minmax(0,2fr)_minmax(340px,1fr)] small:gap-7">
        <div className="flex min-w-0 flex-col gap-6">
          <PresetPanel
            presets={presets}
            products={products}
            selection={selection}
            validation={currentValidation}
            onApplyPreset={applyPreset}
            onSetSlotItem={setSlotItem}
            onChangeQuantity={setQuantity}
            onReplaceVariant={replaceVariant}
          />
          <ComponentPicker
            products={products}
            categories={categories}
            selection={selection}
            activeCategoryId={activeCategoryId}
            onCategoryChange={setActiveCategoryId}
            onChangeQuantity={setQuantity}
          />
        </div>

        <aside
          id="mano-rinkinys"
          aria-label="Mano rinkinys"
          className="min-w-0 scroll-mt-24 small:sticky small:top-[88px] small:max-h-[calc(100dvh-104px)] small:overflow-y-auto small:overscroll-contain"
        >
          <KitSummary
            items={items}
            productByVariant={productByVariant}
            totalAmount={totalAmount}
            currencyCode={currencyCode}
            kitName={kitName}
            onKitNameChange={setKitName}
            onChangeQuantity={setQuantity}
            onClear={() => setSelection({})}
            onSave={handleSave}
            isSaving={isSaving}
            saveError={saveError}
            canSave={canSave}
            saveBlockedReason={saveBlockedReason}
            validation={
              <ValidationPanel
                status={status}
                validation={currentValidation}
                error={validationError?.message ?? null}
                onRetry={() => setRetryToken((token) => token + 1)}
                productByVariant={productByVariant}
                productByHandle={productByHandle}
                onAddByHandle={addByHandle}
                onReplaceVariant={replaceVariant}
                nextStep={nextStep}
              />
            }
          />
        </aside>
      </div>

      {/* Telefone ir planšetėje: kompaktiška juosta su suma ir būsena, veda į tą pačią suvestinę */}
      {items.length > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dedede] bg-white/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur small:hidden"
          data-testid="kit-mobile-bar"
        >
          <div className="mx-auto flex max-w-[640px] items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-lg font-extrabold tabular-nums">{formattedTotal}</p>
              <p className="text-sm text-[#3d3d3d]" aria-live="polite">
                {status === "pending"
                  ? "Tikriname…"
                  : status === "failed"
                    ? "Patikra nepavyko"
                    : errorCount > 0
                      ? `Klaidų: ${errorCount}`
                      : "Klaidų nerasta"}
              </p>
            </div>
            <a
              href="#mano-rinkinys"
              className="shrink-0 rounded-lg bg-[#121212] px-4 py-2.5 text-[15px] font-semibold text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b]"
            >
              Peržiūrėti rinkinį
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
