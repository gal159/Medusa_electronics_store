"use client"

import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { ChevronDownIcon } from "@modules/common/icons/store-icons"

type CatalogMenuProps = {
  categories: { name: string; handle: string }[]
}

const itemClass =
  "block rounded-md px-3 py-2 text-base font-medium tracking-tight text-[#090909] hover:bg-[#f4f4f4] focus-visible:bg-[#f4f4f4] focus-visible:outline-none"

/**
 * Antraštės „Katalogas“: visi komponentai, pagrindinės kategorijos ir
 * vedlio projektai. Headless UI Popover valdo klaviatūrą (Enter, Esc) ir
 * uždarymą paspaudus už lango ribų.
 */
const CatalogMenu = ({ categories }: CatalogMenuProps) => {
  return (
    <Popover className="relative h-full flex items-center">
      <PopoverButton
        className="group flex items-center gap-1.5 h-full hover:text-[#067c29] focus-visible:outline-none focus-visible:underline data-[open]:text-[#067c29]"
        data-testid="nav-catalog-button"
      >
        Katalogas
        <ChevronDownIcon className="h-3.5 w-3.5 transition-transform group-data-[open]:rotate-180" />
      </PopoverButton>
      <PopoverPanel
        className="absolute left-[-12px] top-[calc(100%-6px)] z-50 flex min-w-[230px] flex-col rounded-xl bg-white p-3 shadow-[0_12px_38px_#0002]"
        data-testid="nav-catalog-panel"
      >
        {({ close }) => (
          <>
            <LocalizedClientLink href="/store" className={itemClass} onClick={() => close()}>
              Visi komponentai
            </LocalizedClientLink>
            {categories.length > 0 && <hr className="my-2 border-[#eee]" />}
            {categories.map((category) => (
              <LocalizedClientLink
                key={category.handle}
                href={`/categories/${category.handle}`}
                className={itemClass}
                onClick={() => close()}
              >
                {category.name}
              </LocalizedClientLink>
            ))}
            <hr className="my-2 border-[#eee]" />
            <LocalizedClientLink href="/configurator/vedlys" className={itemClass} onClick={() => close()}>
              Projektai
            </LocalizedClientLink>
          </>
        )}
      </PopoverPanel>
    </Popover>
  )
}

export default CatalogMenu
