"use client"

import { usePathname } from "next/navigation"

import LocalizedClientLink from "@modules/common/components/localized-client-link"

type Props = {
  href: string
  children: React.ComponentProps<typeof LocalizedClientLink>["children"]
  "data-testid"?: string
}

/**
 * Antraštės nuoroda, pažymima kaip aktyvi (žalias pabraukimas ir
 * aria-current), kai atidarytas būtent jos puslapis. Lyginama tiksliai, kad
 * /configurator/vedlys nepažymėtų ir „Konfigūratorius“.
 */
export default function NavLink({ href, children, ...rest }: Props) {
  const pathname = usePathname()
  // /lt/configurator → /configurator (pirmas segmentas – šalies kodas)
  const current = "/" + pathname.split("/").slice(2).join("/")
  const isActive = current.replace(/\/$/, "") === href

  return (
    <LocalizedClientLink
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`relative flex h-full items-center hover:text-[#067c29] focus-visible:outline-none focus-visible:underline ${
        isActive
          ? "after:absolute after:inset-x-0 after:bottom-3 after:h-[3px] after:rounded-full after:bg-[#009530]"
          : ""
      }`}
      {...rest}
    >
      {children}
    </LocalizedClientLink>
  )
}
