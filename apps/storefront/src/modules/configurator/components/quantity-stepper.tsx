"use client"

import { MinusIcon, PlusIcon } from "@modules/common/icons/store-icons"

type Props = {
  quantity: number
  onChange: (quantity: number) => void
  min?: number
  /** Ekrano skaitytuvui: kurios prekės kiekis keičiamas. */
  label?: string
}

const buttonClass =
  "flex h-9 w-9 items-center justify-center text-[#121212] hover:bg-[#f4f4f4] disabled:text-[#bbb] disabled:hover:bg-transparent focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#09823b] focus-visible:outline-offset-2"

export default function QuantityStepper({ quantity, onChange, min = 0, label }: Props) {
  return (
    <div
      className="inline-flex items-center overflow-hidden rounded-lg border border-[#dedede] bg-white"
      role="group"
      aria-label={label ? `Kiekis: ${label}` : "Kiekis"}
    >
      <button
        type="button"
        aria-label="Sumažinti kiekį"
        onClick={() => onChange(Math.max(min, quantity - 1))}
        disabled={quantity <= min}
        className={buttonClass}
      >
        <MinusIcon className="h-4 w-4" />
      </button>
      <span className="min-w-[2.5ch] text-center text-base font-semibold tabular-nums" data-testid="quantity">
        {quantity}
      </span>
      <button
        type="button"
        aria-label="Padidinti kiekį"
        onClick={() => onChange(Math.min(100, quantity + 1))}
        disabled={quantity >= 100}
        className={buttonClass}
      >
        <PlusIcon className="h-4 w-4" />
      </button>
    </div>
  )
}
