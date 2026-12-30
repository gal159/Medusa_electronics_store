"use client"

import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react"
import Image from "next/image"
import { useId, useMemo, useState } from "react"

import { convertToLocale } from "@lib/util/money"
import { CheckIcon, ChevronDownIcon, PlusIcon, SearchIcon } from "@modules/common/icons/store-icons"
import PlaceholderImage from "@modules/common/icons/placeholder-image"

import type { Selection } from "../templates"
import type { ConfiguratorCategory, ConfiguratorProduct } from "../types"
import QuantityStepper from "./quantity-stepper"

type Props = {
  products: ConfiguratorProduct[]
  categories: ConfiguratorCategory[]
  selection: Selection
  activeCategoryId: string | null
  onCategoryChange: (categoryId: string) => void
  onChangeQuantity: (variantId: string, quantity: number) => void
}

/** Kiek kategorijų rodoma eilėje; likusios – po „Daugiau“. */
const PRIMARY_CATEGORY_COUNT = 5

const chipClass = (isActive: boolean) =>
  `inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[15px] font-medium transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b] ${
    isActive
      ? "border-[#121212] bg-[#121212] text-white"
      : "border-[#dedede] bg-white text-[#121212] hover:border-[#121212]"
  }`

export default function ComponentPicker({
  products,
  categories,
  selection,
  activeCategoryId,
  onCategoryChange,
  onChangeQuantity,
}: Props) {
  const [query, setQuery] = useState("")
  // Kortelėje rodomas variantas (prekės id → varianto id). Laikomas čia, kad
  // paieška ar kategorijos keitimas neatstatytų naudotojo pasirinkto varianto.
  const [chosenVariants, setChosenVariants] = useState<Record<string, string>>({})
  const searchId = useId()

  // Kiek skirtingų variantų iš kategorijos yra rinkinyje
  const variantCountByCategory = useMemo(() => {
    const counts = new Map<string, number>()
    for (const product of products) {
      if (!(selection[product.variantId] ?? 0)) {
        continue
      }
      for (const categoryId of product.categoryIds) {
        counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1)
      }
    }
    return counts
  }, [products, selection])

  const activeCategory = categories.find((category) => category.id === activeCategoryId) ?? null
  const primary = categories.slice(0, PRIMARY_CATEGORY_COUNT)
  const more = categories.slice(PRIMARY_CATEGORY_COUNT)
  // Pasirinkta kategorija visada matoma eilėje, net jei ji iš „Daugiau“ sąrašo
  const rowCategories =
    activeCategory && !primary.includes(activeCategory) ? [...primary, activeCategory] : primary

  const groups = useMemo(() => {
    const inCategory = products.filter(
      (product) => !activeCategoryId || product.categoryIds.includes(activeCategoryId)
    )
    const all = groupByProduct(inCategory)
    const needle = normalize(query)
    return needle ? all.filter((variants) => variants.some((variant) => matches(variant, needle))) : all
  }, [products, activeCategoryId, query])

  const selectCategory = (categoryId: string) => {
    setQuery("") // keičiant kategoriją valoma tik paieška, ne rinkinys
    onCategoryChange(categoryId)
  }

  const renderChip = (category: ConfiguratorCategory) => {
    const isActive = category.id === activeCategoryId
    const count = variantCountByCategory.get(category.id) ?? 0
    return (
      <button
        key={category.id}
        type="button"
        onClick={() => selectCategory(category.id)}
        className={chipClass(isActive)}
        aria-pressed={isActive}
        data-testid={`category-${category.handle}`}
      >
        {category.name}
        {count > 0 && (
          <span
            className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-semibold ${
              isActive ? "bg-white text-[#121212]" : "bg-[#121212] text-white"
            }`}
            aria-label={`rinkinyje ${count}`}
          >
            {count}
          </span>
        )}
      </button>
    )
  }

  return (
    <section className="flex flex-col gap-5" aria-labelledby="picker-title" id="komponentai">
      <nav aria-label="Kategorijos" className="flex flex-wrap items-center gap-2">
        {rowCategories.map(renderChip)}
        {more.length > 0 && (
          <Popover className="relative">
            <PopoverButton
              className={`${chipClass(false)} group`}
              data-testid="category-more"
            >
              Daugiau
              <ChevronDownIcon className="h-3.5 w-3.5 transition-transform group-data-[open]:rotate-180" />
            </PopoverButton>
            <PopoverPanel
              anchor={{ to: "bottom end", gap: 8 }}
              className="z-40 flex min-w-[240px] flex-col rounded-xl border border-[#dedede] bg-white p-2 shadow-[0_12px_38px_#0002]"
            >
              {({ close }) => (
                <>
                  {more.map((category) => {
                    const count = variantCountByCategory.get(category.id) ?? 0
                    const isActive = category.id === activeCategoryId
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => {
                          selectCategory(category.id)
                          close()
                        }}
                        aria-pressed={isActive}
                        className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[15px] hover:bg-[#f4f4f4] focus-visible:bg-[#f4f4f4] focus-visible:outline-none ${
                          isActive ? "font-semibold" : ""
                        }`}
                        data-testid={`category-more-${category.handle}`}
                      >
                        {category.name}
                        {count > 0 && <span className="text-sm text-[#5c5c5c]">rinkinyje {count}</span>}
                      </button>
                    )
                  })}
                </>
              )}
            </PopoverPanel>
          </Popover>
        )}
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 id="picker-title" className="text-2xl font-extrabold tracking-tight text-[#121212]">
            {activeCategory?.name ?? "Komponentai"}
          </h2>
          <span
            className="rounded-full bg-[#f0f0f0] px-2.5 py-0.5 text-sm font-semibold text-[#121212]"
            aria-label={`Rodoma prekių: ${groups.length}`}
            data-testid="visible-count"
          >
            {groups.length}
          </span>
        </div>
        <div className="relative w-full xsmall:w-72">
          <label htmlFor={searchId} className="sr-only">
            Ieškoti komponento kategorijoje {activeCategory?.name ?? ""}
          </label>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5c5c5c]" />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ieškoti komponento"
            className="h-10 w-full rounded-lg border border-[#dedede] bg-white pl-9 pr-3 text-[15px] placeholder:text-[#8a8a8a] focus-visible:border-[#09823b] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#09823b]/30"
            data-testid="component-search"
          />
        </div>
      </div>

      {activeCategory?.description && !query && (
        <p className="-mt-2 text-sm text-[#5c5c5c]">{activeCategory.description}</p>
      )}

      {groups.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-[#dedede] p-6" data-testid="search-empty">
          <p className="text-[15px] text-[#121212]">
            Kategorijoje „{activeCategory?.name}“ pagal „{query}“ nieko nerasta.
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="rounded-lg border border-[#121212] px-4 py-2 text-sm font-semibold hover:bg-[#121212] hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b]"
            data-testid="search-clear"
          >
            Išvalyti paiešką
          </button>
        </div>
      ) : (
        <ul
          className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-3.5"
          data-testid="component-list"
        >
          {groups.map((variants) => {
            const productId = variants[0].id
            const chosenVariantId =
              chosenVariants[productId] ??
              variants.find((variant) => (selection[variant.variantId] ?? 0) > 0)?.variantId ??
              variants[0].variantId
            return (
              <ComponentCard
                key={productId}
                variants={variants}
                chosenVariantId={chosenVariantId}
                onChooseVariant={(variantId) =>
                  setChosenVariants((current) => ({ ...current, [productId]: variantId }))
                }
                selection={selection}
                onChangeQuantity={onChangeQuantity}
              />
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** Sugrupuoja variantų įrašus į prekes, išlaikant pradinę tvarką. */
function groupByProduct(entries: ConfiguratorProduct[]): ConfiguratorProduct[][] {
  const groups = new Map<string, ConfiguratorProduct[]>()
  for (const entry of entries) {
    const group = groups.get(entry.id) ?? []
    group.push(entry)
    groups.set(entry.id, group)
  }
  return Array.from(groups.values())
}

/** Mažosios raidės be diakritikų: „įtampa“ randama ir rašant „itampa“. */
function normalize(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
}

/** Paieška pagal pavadinimą, modelį (handle), paantraštę ir variantą. */
function matches(product: ConfiguratorProduct, needle: string): boolean {
  return [product.title, product.handle, product.subtitle, product.variantTitle].some(
    (field) => field && normalize(field).includes(needle)
  )
}

/**
 * Horizontali prekės kortelė. Kelių variantų prekėje (pvz., maitinimo šaltinis
 * 2–10 A) rodomas variantų pasirinkimas; kiekis ir „Pridėti“ taikomi
 * pasirinktam variantui. Žalias rėmelis reiškia, kad rodomas variantas jau
 * rinkinyje – tai pasirinkimas, ne suderinamumo išvada.
 */
function ComponentCard({
  variants,
  chosenVariantId,
  onChooseVariant,
  selection,
  onChangeQuantity,
}: {
  variants: ConfiguratorProduct[]
  chosenVariantId: string
  onChooseVariant: (variantId: string) => void
  selection: Selection
  onChangeQuantity: (variantId: string, quantity: number) => void
}) {
  const product = variants.find((variant) => variant.variantId === chosenVariantId) ?? variants[0]
  const quantity = selection[product.variantId] ?? 0
  const isSelected = quantity > 0
  const otherInKit = variants.filter(
    (variant) => variant.variantId !== product.variantId && (selection[variant.variantId] ?? 0) > 0
  )
  const variantSelectId = useId()

  return (
    <li
      className={`grid min-w-0 grid-cols-[34%_minmax(0,1fr)] items-center gap-3 rounded-[14px] border bg-white p-3 xsmall:grid-cols-[40%_minmax(0,1fr)] xsmall:gap-4 xsmall:p-4 ${
        isSelected ? "border-[#09823b] shadow-[inset_0_0_0_1px_#09823b]" : "border-[#dedede]"
      }`}
      data-testid={`component-${product.handle}`}
      data-selected={isSelected}
    >
      <div className="relative h-[110px] w-full small:h-[clamp(110px,10vw,150px)]">
        {product.thumbnail ? (
          <Image
            src={product.thumbnail}
            alt=""
            fill
            sizes="(max-width: 512px) 34vw, 200px"
            className="object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center rounded-lg bg-[#f4f4f4]">
            <PlaceholderImage size={28} />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-2 border-l border-[#eee] pl-3 xsmall:pl-4 [overflow-wrap:anywhere]">
        <div>
          <h3 className="text-[17px] font-bold leading-tight tracking-tight text-[#121212]">{product.title}</h3>
          {product.subtitle && <p className="mt-1 text-sm text-[#5c5c5c]">{product.subtitle}</p>}
        </div>

        {variants.length > 1 && (
          <div className="flex flex-col gap-1">
            <label htmlFor={variantSelectId} className="text-xs text-[#5c5c5c]">
              Variantas
            </label>
            <select
              id={variantSelectId}
              value={product.variantId}
              onChange={(event) => onChooseVariant(event.target.value)}
              className="h-9 rounded-lg border border-[#dedede] bg-white px-2 text-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#09823b]"
              data-testid="variant-select"
            >
              {variants.map((variant) => {
                const inKit = selection[variant.variantId] ?? 0
                return (
                  <option key={variant.variantId} value={variant.variantId}>
                    {variant.variantTitle}
                    {inKit > 0 ? ` (rinkinyje: ${inKit})` : ""}
                  </option>
                )
              })}
            </select>
            {otherInKit.length > 0 && (
              <p className="text-xs text-[#5c5c5c]">
                Rinkinyje taip pat: {otherInKit.map((variant) => variant.variantTitle).join(", ")}
              </p>
            )}
          </div>
        )}

        <p className="text-lg font-extrabold tracking-tight text-[#121212]">
          {product.priceAmount !== null
            ? convertToLocale({ amount: product.priceAmount, currency_code: product.currencyCode })
            : "–"}
        </p>

        {isSelected ? (
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#e2f8e9] px-3 text-sm font-semibold text-[#125f31]"
              data-testid="component-added"
            >
              <CheckIcon className="h-4 w-4" stroke="#09823b" />
              Pridėta
            </span>
            <QuantityStepper
              quantity={quantity}
              label={product.title}
              onChange={(next) => onChangeQuantity(product.variantId, next)}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onChangeQuantity(product.variantId, 1)}
            className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg bg-[#121212] px-4 text-sm font-semibold text-white hover:bg-[#09823b] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b]"
            aria-label={`Pridėti ${product.title}${product.variantTitle ? ` (${product.variantTitle})` : ""}`}
            data-testid="add-component"
          >
            <PlusIcon className="h-4 w-4" />
            Pridėti
          </button>
        )}
      </div>
    </li>
  )
}
