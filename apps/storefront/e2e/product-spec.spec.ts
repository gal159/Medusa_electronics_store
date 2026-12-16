import { expect, test } from "@playwright/test"

/**
 * Produkto puslapio techninė specifikacija (FR-2). Vertės – iš seed duomenų
 * (backend `src/lib/component-spec-data.ts`, ElecFreaks HC-SR04 datasheet).
 */
test.describe("Produkto techninė specifikacija", () => {
  test("HC-SR04: 5 V, 15 mA, 5 V tolerancija ir datasheet nuoroda", async ({ page }) => {
    await page.goto("/lt/products/hc-sr04")

    const spec = page.getByTestId("technical-spec")
    await expect(spec).toBeVisible()

    const row = (label: string) => spec.getByTestId("spec-row").filter({ hasText: label })
    await expect(row("Maitinimo įtampa")).toContainText("5 V")
    await expect(row("Srovė")).toContainText("15 mA")
    await expect(row("Sąsajos")).toContainText("Skaitmeninis I/O (2 kont.)")
    await expect(row("Toleruoja 5 V signalus")).toContainText("Taip")
    await expect(spec.getByTestId("datasheet-link")).toHaveAttribute("href", /HCSR04\.pdf$/)
  })

  // Produktas be specifikacijos (component_spec: null) tikrinamas integraciniame
  // teste: visi seed produktai turi specifikaciją.
  test("Breadboard (priedas): be datasheet ir be 5 V tolerancijos eilutės", async ({ page }) => {
    await page.goto("/lt/products/breadboard-830")

    const spec = page.getByTestId("technical-spec")
    await expect(spec.getByTestId("spec-row").filter({ hasText: "Tipas" })).toContainText("Priedas")
    await expect(spec).toContainText("Duomenų lapas dar nenurodytas")
    await expect(spec.getByTestId("datasheet-link")).toHaveCount(0)
    await expect(spec.getByTestId("spec-row").filter({ hasText: "Toleruoja 5 V" })).toHaveCount(0)
  })
})
