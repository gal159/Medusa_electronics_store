/**
 * Variklio pasiūlymų pritaikymas – tai, ką konfigūratoriuje naudotojas daro
 * mygtukais „Pridėti“ ir „Pakeisti“, tik automatiškai:
 *  - `replaceWithVariantId` → pakeičiamas variantas (pvz., galingesnis PSU, R4);
 *  - `productHandle` + `replaceItemId` → eilutė pakeičiama kita preke (R9);
 *  - `productHandle` → pridedama prekė (lygių keitiklis R3, MB102 R4, priedai R8).
 * Pritaikomi klaidų pasiūlymai, R4 įspėjimų variantų pakeitimai ir R8 priedai.
 * Kiti įspėjimai paliekami: juos įvertina rikiavimas (mažiau įspėjimų laimi).
 */
import type { ValidationReport } from "../engine/types"
import { makeLine, type KitLine } from "./kit-lines"
import { OWNED_ITEM_HANDLES } from "./needs"
import type { Catalog, OwnedItem } from "./types"

export function applySuggestions(
  lines: KitLine[],
  report: ValidationReport,
  catalog: Catalog,
  owned: ReadonlySet<OwnedItem>
): { lines: KitLine[]; changed: boolean } {
  const ownedHandles = new Set([...owned].map((item) => OWNED_ITEM_HANDLES[item]))
  let next = [...lines]
  let changed = false

  for (const result of report.results) {
    const suggestion = result.suggestion
    if (!suggestion) {
      continue
    }
    const actionable =
      result.severity === "error" ||
      (result.severity === "warning" && Boolean(suggestion.replaceWithVariantId)) ||
      (result.severity === "info" && result.ruleId === "R8")
    if (!actionable) {
      continue
    }

    if (suggestion.replaceItemId && suggestion.replaceWithVariantId) {
      const index = next.findIndex((line) => line.variantId === suggestion.replaceItemId)
      if (index >= 0 && next[index].variantId !== suggestion.replaceWithVariantId) {
        next[index] = { ...next[index], variantId: suggestion.replaceWithVariantId }
        changed = true
      }
      continue
    }

    const handle = suggestion.productHandle
    if (!handle || ownedHandles.has(handle) || next.some((line) => line.handle === handle)) {
      continue
    }
    const added = makeLine(catalog, handle, result.ruleId === "R8" ? "accessory" : "fix", {
      addedByRule: result.ruleId,
    })
    if (!added) {
      continue
    }
    if (suggestion.replaceItemId) {
      next = next.filter((line) => line.variantId !== suggestion.replaceItemId)
    }
    next.push(added)
    changed = true
  }

  return { lines: next, changed }
}
