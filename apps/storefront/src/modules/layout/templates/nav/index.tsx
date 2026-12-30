import { Suspense } from "react"

import { listCategories } from "@lib/data/categories"
import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { BagIcon, LogoIcon, UserIcon } from "@modules/common/icons/store-icons"
import CartButton from "@modules/layout/components/cart-button"
import CatalogMenu from "@modules/layout/components/catalog-menu"
import NavLink from "@modules/layout/components/nav-link"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"

const linkClass = "hover:text-[#067c29] focus-visible:outline-none focus-visible:underline"

export default async function Nav() {
  const [regions, locales, currentLocale, categories] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
    listCategories({ fields: "id,name,handle,parent_category_id" }).catch(() => []),
  ])
  const topCategories = categories
    .filter((category) => !category.parent_category_id)
    .map(({ name, handle }) => ({ name, handle }))

  return (
    <div className="sticky top-0 inset-x-0 z-50 group">
      <header className="relative h-16 small:h-[72px] mx-auto border-b duration-200 bg-white border-ui-border-base">
        <nav
          aria-label="Pagrindinė navigacija"
          className="content-container flex items-center gap-x-3 xsmall:gap-x-4 small:gap-x-8 w-full h-full text-[15px] large:text-[17px] font-semibold tracking-tight text-[#090909]"
        >
          <div className="h-full shrink-0">
            <SideMenu regions={regions} locales={locales} currentLocale={currentLocale} />
          </div>

          <LocalizedClientLink
            href="/"
            className="flex items-center gap-1.5 xsmall:gap-2 shrink-0 whitespace-nowrap text-[15px] xsmall:text-xl large:text-2xl font-extrabold tracking-tighter hover:text-[#067c29] focus-visible:outline-none focus-visible:underline"
            data-testid="nav-store-link"
          >
            <LogoIcon className="h-6 w-6 large:h-8 large:w-8" />
            <span className="hidden 2xsmall:inline">Elektronikos komponentai</span>
          </LocalizedClientLink>

          <div className="hidden small:flex items-center gap-x-8 h-full ml-2">
            <CatalogMenu categories={topCategories} />
            <NavLink href="/configurator/vedlys" data-testid="nav-wizard-link">
              Rinkinio vedlys
            </NavLink>
            <NavLink href="/configurator" data-testid="nav-configurator-link">
              Konfigūratorius
            </NavLink>
          </div>

          <div className="flex items-center gap-x-3 xsmall:gap-x-4 small:gap-x-6 h-full ml-auto">
            <Search />
            <LocalizedClientLink
              className={`hidden xsmall:flex items-center ${linkClass}`}
              href="/account"
              aria-label="Paskyra"
              data-testid="nav-account-link"
            >
              <UserIcon className="h-6 w-6" />
            </LocalizedClientLink>
            <Suspense
              fallback={
                <LocalizedClientLink
                  className={`flex items-center gap-1 ${linkClass}`}
                  href="/cart"
                  aria-label="Krepšelis, 0 prekių"
                  data-testid="nav-cart-link"
                >
                  <BagIcon className="h-6 w-6" />
                  (0)
                </LocalizedClientLink>
              }
            >
              <CartButton />
            </Suspense>
          </div>
        </nav>
      </header>
    </div>
  )
}
