"use client"

import type { ReactNode } from "react"

type Props = {
  title: string
  description?: string
  selected?: boolean
  onSelect: () => void
  art?: ReactNode
  /** Kortelė „Nežinau“ – vizualiai tylesnė. */
  muted?: boolean
  multi?: boolean
  testId?: string
}

/** Atsakymo kortelė: visas plotas paspaudžiamas, pasirinkimas pažymimas rėmeliu. */
export default function OptionCard({ title, description, selected, onSelect, art, muted, multi, testId }: Props) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={Boolean(selected)}
      onClick={onSelect}
      data-testid={testId}
      className={[
        "flex h-full flex-col gap-2 rounded-xl border bg-white p-4 text-left transition-colors",
        "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#08742d]",
        selected
          ? "border-[#07852d] bg-[#f1faf3] shadow-[0_0_0_1px_#07852d]"
          : "border-[#d7dad8] hover:border-[#07852d]",
        muted ? "border-dashed" : "",
      ].join(" ")}
    >
      {art}
      <span className={muted ? "text-base-regular text-ui-fg-subtle" : "text-base-semi text-ui-fg-base"}>
        {title}
      </span>
      {description && <span className="text-small-regular text-ui-fg-subtle">{description}</span>}
    </button>
  )
}
