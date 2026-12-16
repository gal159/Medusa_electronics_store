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
        "flex h-full flex-col gap-2 rounded-lg border p-4 text-left transition-colors",
        selected
          ? "border-ui-fg-interactive bg-ui-bg-highlight"
          : "border-ui-border-base hover:border-ui-border-strong hover:bg-ui-bg-subtle",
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
