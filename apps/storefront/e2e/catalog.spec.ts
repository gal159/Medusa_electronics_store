import { expect, test } from "@playwright/test"

/**
 * FR-1: komponentas randamas pagal pavadinimą arba kategoriją ir rodomas su
 * kaina eurais. Kaina netikrinama konkrečia suma, nes ji priklauso nuo
 * katalogo duomenų; tikrinama, kad ji yra ir abiejuose puslapiuose sutampa.
 */
const EUR_PRICE = /^€\d+\.\d{2}$/

test.describe("Katalogas (FR-1)", () => {
  test("HC-SR04 randamas paieška pagal modelį ir kategorijoje „Jutikliai“, abiem atvejais su ta pačia kaina", async ({
    page,
  }) => {
    await page.goto("/lt/search")
    await page.getByRole("searchbox", { name: "Ieškoti prekių" }).fill("HC-SR04")
    await page.getByRole("button", { name: "Ieškoti" }).click()

    await expect(page).toHaveURL(/\/lt\/search\?q=HC-SR04/)
    const searchHit = page.getByTestId("search-results").locator('a[href="/lt/products/hc-sr04"]')
    await expect(searchHit).toContainText("HC-SR04 ultragarsinis atstumo jutiklis")
    const searchPrice = (await searchHit.getByTestId("price").innerText()).trim()
    expect(searchPrice).toMatch(EUR_PRICE)

    await page.goto("/lt/categories/jutikliai")
    await expect(page.getByRole("heading", { name: "Jutikliai" })).toBeVisible()
    const categoryHit = page.locator('a[href="/lt/products/hc-sr04"]')
    await expect(categoryHit).toContainText("HC-SR04 ultragarsinis atstumo jutiklis")
    await expect(categoryHit).toContainText(searchPrice)
  })

  test("paieška be rezultatų praneša lietuviškai", async ({ page }) => {
    await page.goto("/lt/search?q=neegzistuojantis-modelis-xyz")
    await expect(page.getByText("Pagal paiešką prekių nerasta")).toBeVisible()
  })
})
