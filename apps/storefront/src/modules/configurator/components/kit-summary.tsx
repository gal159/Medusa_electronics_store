"use client"

import Image from "next/image"
import { useEffect, useRef, useState, type ReactNode } from "react"

import { convertToLocale } from "@lib/util/money"
import { BagIcon, PencilIcon, TrashIcon } from "@modules/common/icons/store-icons"
import PlaceholderImage from "@modules/common/icons/placeholder-image"

import type { ConfiguratorProduct, KitItemInput } from "../types"
import QuantityStepper from "./quantity-stepper"

type Props = {
  items: KitItemInput[]
  productByVariant: Map<string, ConfiguratorProduct>
  totalAmount: number
  currencyCode: string
  kitName: string
  onKitNameChange: (name: string) => void
  onChangeQuantity: (variantId: string, quantity: number) => void
  onClear: () => void
  onSave: () => void
  isSaving: boolean
  saveError: string | null
  /** Ar galima saugoti: aktuali ataskaita, isOrderable ir ne vyksta saugojimas. */
  canSave: boolean
  /** Kodėl išsaugoti negalima (rodoma po mygtuku), jei rinkinys netuščias. */
  saveBlockedReason: string | null
  /** Suderinamumo patikros blokas toje pačioje kortelėje. */
  validation: ReactNode
}

const DEFAULT_KIT_NAME = "Mano rinkinys"

/** 1 komponentas, 2 komponentai, 10 komponentų, 21 komponentas. */
export function componentCountLabel(count: number): string {
  const lastTwo = count % 100
  const last = count % 10
  if (last === 1 && lastTwo !== 11) return `${count} komponentas`
  if (last >= 2 && last <= 9 && (lastTwo < 12 || lastTwo > 19)) return `${count} komponentai`
  return `${count} komponentų`
}

/**
 * „Mano rinkinys“: pavadinimas (redaguojamas pieštuku), eilutės, patikra,
 * suma ir išsaugojimas vienoje kortelėje. Būseną valdo šablonas, čia tik vaizdas.
 */
export default function KitSummary({
  items,
  productByVariant,
  totalAmount,
  currencyCode,
  kitName,
  onKitNameChange,
  onChangeQuantity,
  onClear,
  onSave,
  isSaving,
  saveError,
  canSave,
  saveBlockedReason,
  validation,
}: Props) {
  const [isEditingName, setIsEditingName] = useState(false)
  const [isConfirmingClear, setIsConfirmingClear] = useState(false)
  const nameBeforeEdit = useRef(kitName)
  const nameInput = useRef<HTMLInputElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const cancelClearButton = useRef<HTMLButtonElement>(null)
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0)

  useEffect(() => {
    if (isEditingName) nameInput.current?.focus()
  }, [isEditingName])

  useEffect(() => {
    if (isConfirmingClear) cancelClearButton.current?.focus()
  }, [isConfirmingClear])

  const finishEditing = (restore: boolean) => {
    if (restore) {
      onKitNameChange(nameBeforeEdit.current)
    } else if (!kitName.trim()) {
      onKitNameChange(DEFAULT_KIT_NAME)
    }
    setIsEditingName(false)
    // Fokusas grąžinamas į pieštuką, kad klaviatūros naudotojas nepasimestų
    requestAnimationFrame(() => editButton.current?.focus())
  }

  return (
    <div
      className="flex flex-col gap-5 rounded-[14px] border border-[#dedede] bg-white p-5 small:p-6"
      data-testid="kit-summary"
    >
      <header className="flex flex-col gap-0.5">
        {isEditingName ? (
          <div className="flex items-center gap-2">
            <label htmlFor="kit-name-input" className="sr-only">
              Rinkinio pavadinimas
            </label>
            <input
              id="kit-name-input"
              ref={nameInput}
              value={kitName}
              onChange={(event) => onKitNameChange(event.target.value)}
              onBlur={() => finishEditing(false)}
              onKeyDown={(event) => {
                if (event.key === "Enter") finishEditing(false)
                if (event.key === "Escape") finishEditing(true)
              }}
              maxLength={120}
              className="h-11 min-w-0 flex-1 rounded-lg border border-[#09823b] px-3 text-xl font-bold outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#09823b]/30"
              data-testid="kit-name"
            />
          </div>
        ) : (
          <div className="flex items-start gap-2">
            <h2 className="min-w-0 text-2xl font-extrabold tracking-tight text-[#121212] [overflow-wrap:anywhere]" data-testid="kit-title">
              {kitName}
            </h2>
            <button
              ref={editButton}
              type="button"
              onClick={() => {
                nameBeforeEdit.current = kitName
                setIsEditingName(true)
              }}
              className="mt-1 shrink-0 rounded-md p-1 text-[#121212] hover:bg-[#f4f4f4] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#09823b]"
              aria-label="Keisti rinkinio pavadinimą"
              data-testid="kit-name-edit"
            >
              <PencilIcon className="h-5 w-5" />
            </button>
          </div>
        )}
        <p className="text-[15px] text-[#5c5c5c]" data-testid="kit-count">
          {items.length ? componentCountLabel(totalQuantity) : "Rinkinys tuščias"}
        </p>
      </header>

      {items.length > 0 && (
        <ul className="flex flex-col divide-y divide-[#eee]">
          {items.map((item) => {
            const product = productByVariant.get(item.variant_id)
            if (!product) {
              return null
            }
            return (
              <li
                key={item.variant_id}
                className="grid grid-cols-[64px_minmax(0,1fr)] gap-x-3 gap-y-2 py-3 first:pt-0"
                data-testid={`kit-line-${product.handle}`}
              >
                <div className="relative row-span-2 h-14 w-16">
                  {product.thumbnail ? (
                    <Image src={product.thumbnail} alt="" fill sizes="64px" className="object-contain" />
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-md bg-[#f4f4f4]">
                      <PlaceholderImage size={20} />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold leading-tight text-[#121212] [overflow-wrap:anywhere]">
                    {product.title}
                  </p>
                  {product.variantTitle && <p className="text-sm text-[#5c5c5c]">Variantas: {product.variantTitle}</p>}
                </div>
                <div className="col-start-2 flex items-center justify-between gap-2">
                  <QuantityStepper
                    quantity={item.quantity}
                    label={product.title}
                    onChange={(next) => onChangeQuantity(item.variant_id, next)}
                  />
                  <span className="ml-auto text-[15px] font-bold tabular-nums" data-testid="kit-line-price">
                    {product.priceAmount !== null
                      ? convertToLocale({
                          amount: product.priceAmount * item.quantity,
                          currency_code: product.currencyCode,
                        })
                      : "–"}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(item.variant_id, 0)}
                    className="rounded-md p-1.5 text-[#121212] hover:bg-[#fff0ef] hover:text-[#92231f] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#09823b]"
                    aria-label={`Pašalinti ${product.title}${product.variantTitle ? ` (${product.variantTitle})` : ""}`}
                    data-testid="kit-line-remove"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {items.length > 0 &&
        (isConfirmingClear ? (
          <div
            className="flex flex-col gap-2 rounded-[10px] border border-[#dedede] bg-[#f7f7f7] p-3"
            role="alertdialog"
            aria-labelledby="clear-kit-question"
            data-testid="clear-kit-confirm"
          >
            <p id="clear-kit-question" className="text-[15px] text-[#121212]">
              Išvalyti visą rinkinį? Krepšelis nepasikeis.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsConfirmingClear(false)
                  onClear()
                }}
                className="rounded-lg bg-[#92231f] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#7a1c19] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b]"
                data-testid="clear-kit-yes"
              >
                Taip, išvalyti
              </button>
              <button
                ref={cancelClearButton}
                type="button"
                onClick={() => setIsConfirmingClear(false)}
                className="rounded-lg border border-[#121212] bg-white px-3 py-1.5 text-sm font-semibold hover:bg-[#121212] hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b]"
                data-testid="clear-kit-cancel"
              >
                Atšaukti
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsConfirmingClear(true)}
            className="-mt-2 w-fit text-sm text-[#5c5c5c] underline underline-offset-4 hover:text-[#92231f] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b]"
            data-testid="clear-kit"
          >
            Išvalyti rinkinį
          </button>
        ))}

      <div className="border-t border-[#eee] pt-5">{validation}</div>

      <div className="flex flex-col gap-3 border-t border-[#eee] pt-5">
        <div className="flex items-baseline justify-between">
          <span className="text-lg text-[#3d3d3d]">Iš viso</span>
          <span className="text-2xl font-extrabold tracking-tight tabular-nums" data-testid="kit-total">
            {convertToLocale({ amount: totalAmount, currency_code: currencyCode })}
          </span>
        </div>
        <button
          type="button"
          onClick={onSave}
          disabled={!canSave}
          className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#121212] px-4 text-[17px] font-bold text-white hover:bg-[#09823b] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b] disabled:cursor-not-allowed disabled:bg-[#9a9a9a]"
          data-testid="save-kit"
        >
          <BagIcon className="h-6 w-6" />
          {isSaving ? "Dedama į krepšelį…" : "Išsaugoti ir įdėti į krepšelį"}
        </button>
        {items.length > 0 && saveBlockedReason && (
          <p className="text-sm text-[#5c5c5c]" data-testid="save-blocked-reason">
            {saveBlockedReason}
          </p>
        )}
        {saveError && <p className="text-sm text-[#92231f]">{saveError}</p>}
      </div>
    </div>
  )
}
