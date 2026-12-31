import { expect, test } from "@playwright/test"
import { ConfiguratorPage } from "./configurator.page"

/**
 * Rinkinio vedlio E2E scenarijai (FR-15, NFR-10). Laukiami rinkiniai –
 * žr. backend'o recommender testus; čia tikrinamas visas kelias naršyklėje.
 */
test.describe("Rinkinio vedlys", () => {
  test("A: oro stotelė su „Nežinau“ → pilnas rinkinys → krepšelis", async ({ page }) => {
    await page.goto("/lt")
    await page.getByTestId("hero-wizard-link").click()
    await expect(page.getByTestId("wizard")).toBeVisible()

    await page.getByTestId("wizard-project-weather-station").click()
    await page.getByTestId("wizard-unknown").click() // Kur įrenginys veiks?
    await page.getByTestId("wizard-next").click() // Nieko neturiu

    const result = page.getByTestId("wizard-result")
    await expect(result).toHaveAttribute("data-status", "complete")
    const items = page.getByTestId("wizard-item")
    // Slėgį matuojantis jutiklis ir pilnumo priedai
    await expect(items.and(page.locator('[data-handle="bme280-modulis-3v3"]'))).toHaveCount(1)
    await expect(items.and(page.locator('[data-handle="breadboard-830"]'))).toHaveCount(1)
    await expect(page.getByTestId("wizard-assumed")).toContainText("elektros lizdo")
    await expect(page.getByTestId("wizard-extras")).toContainText("Kompiuteris")

    const itemCount = await items.count()
    await page.getByTestId("wizard-add-to-cart").click()
    await page.waitForURL("**/lt/cart")
    await expect(page.getByTestId("product-row")).toHaveCount(itemCount)
    await expect(page.getByTestId("product-kit").first()).toHaveText("Rinkinys: Oro stotelė namams")
  })

  test("B: 144 LED/m × 5 m → paaiškinimas ir alternatyvos; 30 LED/m → konfigūratorius be klaidų", async ({ page }) => {
    await page.goto("/lt/configurator/vedlys")
    await page.getByTestId("wizard-project-led-lighting").click()
    await page.getByTestId("wizard-light-effects").click()
    await page.getByTestId("wizard-density-144").click()
    await page.getByTestId("wizard-length").fill("5")
    await page.getByTestId("wizard-next").click()
    await page.getByTestId("wizard-control-phone").click()

    await expect(page.getByTestId("wizard-result")).toHaveAttribute("data-status", "none")
    await expect(page.getByTestId("wizard-unmet")).toContainText("nėra pakankamai galingo maitinimo šaltinio")
    await expect(page.getByTestId("wizard-add-to-cart")).toHaveCount(0)

    await page.getByTestId("wizard-alternative").filter({ hasText: "30 taškų metre, 5 m" }).click()
    await expect(page.getByTestId("wizard-result")).toHaveAttribute("data-status", "complete")
    await expect(page.getByTestId("wizard-items")).toContainText("8 A")
    // R10 paprasta kalba: 5 m juosta – maitinimas keliose vietose
    await expect(page.getByTestId("wizard-extras")).toContainText("keliose vietose")

    // „Noriu pakeisti“: tas pats rinkinys konfigūratoriuje, jo patikra be klaidų
    await page.getByTestId("wizard-edit").click()
    const configurator = new ConfiguratorPage(page)
    await expect(page.getByTestId("configurator")).toBeVisible()
    await expect(page.getByTestId("kit-summary")).toContainText("30 LED/m")
    await configurator.expectErrors(0)
    await expect(configurator.saveButton()).toBeEnabled()
  })

  test("C: pradžios puslapio kortelė „LED apšvietimas“ atveria vedlį su pasirinktu projektu", async ({ page }) => {
    await page.goto("/lt")
    await page.getByTestId("home-project-led-lighting").click()
    await page.waitForURL("**/lt/configurator/vedlys?projektas=led-lighting")

    // Projekto klausimas praleistas: iškart klausiama apie šviesą, etapas – „Klausimai“
    await expect(page.getByTestId("wizard-progress")).toHaveText("Klausimas 1 iš 4")
    await expect(page.getByTestId("wizard-stage-questions")).toHaveAttribute("aria-current", "step")
    await expect(page.getByTestId("wizard-light-effects")).toBeVisible()

    // „Atgal“ grąžina į projektų sąrašą, etapas perskaičiuojamas
    await page.getByTestId("wizard-back").click()
    await expect(page.getByTestId("wizard-project-led-lighting")).toBeVisible()
    await expect(page.getByTestId("wizard-stage-project")).toHaveAttribute("aria-current", "step")
  })

  test("D: nežinomas projektas nuorodoje → vedlys nuo projekto pasirinkimo", async ({ page }) => {
    await page.goto("/lt/configurator/vedlys?projektas=nera-tokio")
    await expect(page.getByTestId("wizard-project-weather-station")).toBeVisible()
    await expect(page.getByTestId("wizard-progress")).toHaveCount(0)
  })

  test("E: devynios projektų kortelės, etapų juosta ir klaviatūra", async ({ page }) => {
    await page.goto("/lt/configurator/vedlys")
    await expect(page.locator("h1")).toHaveCount(1)
    await expect(page.getByTestId("wizard-stage-project")).toHaveAttribute("aria-current", "step")
    await expect(page.getByTestId("wizard-configurator-link")).toHaveAttribute("href", "/lt/configurator")

    const cards = page.locator('[data-testid^="wizard-project-"]')
    await expect(cards).toHaveCount(9)
    // Iš anksto niekas nepasirinkta
    await expect(page.locator('[data-testid^="wizard-project-"][data-current="true"]')).toHaveCount(0)
    // Kiekviena kortelė su savo iliustracija (dekoratyvi: alt="")
    const sources = await cards.locator("img").evaluateAll((images) =>
      images.map((image) => (image as HTMLImageElement).getAttribute("src"))
    )
    expect(new Set(sources).size).toBe(9)

    // Enter ant kortelės pasirenka projektą, fokusas pereina į naują žingsnį
    await page.getByTestId("wizard-project-distance-meter").focus()
    await page.keyboard.press("Enter")
    await expect(page.getByTestId("wizard-stage-questions")).toHaveAttribute("aria-current", "step")
    await expect(page.locator("section[data-step]")).toBeFocused()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Kur norite matyti rezultatą?")

    // Grįžus atgal ankstesnis pasirinkimas pažymėtas; tarpas pasirenka kitą projektą
    await page.getByTestId("wizard-back").click()
    await expect(page.getByTestId("wizard-project-distance-meter")).toHaveAttribute("data-current", "true")
    await page.getByTestId("wizard-project-custom").focus()
    await page.keyboard.press("Space")
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Ką įrenginys turi daryti?")
    // „Kitas projektas“ be pasirinktų veiksmų toliau neleidžia
    await expect(page.getByTestId("wizard-next")).toBeDisabled()
  })

  test("F: laukimas ir ryšio klaida nerodomi kaip sėkmė; pakartojus – rezultatas", async ({ page }) => {
    await page.goto("/lt/configurator/vedlys?projektas=weather-station")
    // Rekomendacijos serverio veiksmas (POST su `next-action` ir atsakymais): pirmas sulaikomas ir nutraukiamas
    let attempts = 0
    await page.route("**/lt/configurator/vedlys**", async (route) => {
      const request = route.request()
      if (request.method() !== "POST" || !request.headers()["next-action"] || !request.postData()?.includes("projectId")) {
        return route.continue()
      }
      attempts++
      if (attempts === 1) {
        await new Promise((resolve) => setTimeout(resolve, 1_000))
        return route.abort("internetdisconnected")
      }
      return route.continue()
    })

    await page.getByTestId("wizard-unknown").click()
    await page.getByTestId("wizard-next").click()
    await expect(page.getByTestId("wizard-stage-result")).toHaveAttribute("aria-current", "step")
    await expect(page.getByTestId("wizard-loading")).toBeVisible()
    await expect(page.getByTestId("wizard-error")).toContainText("Nepavyko susisiekti su serveriu")
    await expect(page.getByTestId("wizard-result")).toHaveCount(0)
    await expect(page.getByTestId("wizard-add-to-cart")).toHaveCount(0)

    // Atgal ir vėl pirmyn – nauja užklausa, rodomas tik jos rezultatas
    await page.getByTestId("wizard-back").click()
    await page.getByTestId("wizard-next").click()
    await expect(page.getByTestId("wizard-result")).toHaveAttribute("data-status", "complete")
    await expect(page.getByTestId("wizard-error")).toHaveCount(0)
  })

  test("G: „Kitas projektas“ – funkcijų kortelės ir suvestinė „Mano projektas“", async ({ page }) => {
    await page.goto("/lt/configurator/vedlys?projektas=custom")
    const tiles = page.locator('[data-testid^="wizard-need-"]')
    const count = page.getByTestId("wizard-summary-count")
    const next = page.getByTestId("wizard-next")

    // 10 funkcijų su skirtingomis iliustracijomis, niekas nepažymėta, „Toliau“ išjungtas
    await expect(tiles).toHaveCount(10)
    const sources = await tiles.locator("img").evaluateAll((images) => images.map((image) => image.getAttribute("src")))
    expect(new Set(sources).size).toBe(10)
    await expect(page.locator('[data-testid^="wizard-need-"] input:checked')).toHaveCount(0)
    await expect(count).toHaveText("Pasirinktos funkcijos (0)")
    await expect(next).toBeDisabled()
    await expect(page.getByTestId("wizard-stage-project")).toHaveAttribute("data-done", "true")
    await expect(page.getByTestId("wizard-stage-questions")).toHaveAttribute("aria-current", "step")

    // Kiekviena kortelė: vienas paspaudimas – vienas būsenos pakeitimas
    for (const tile of await tiles.all()) {
      const checkbox = tile.getByRole("checkbox")
      await tile.click()
      await expect(checkbox).toBeChecked()
      await tile.click()
      await expect(checkbox).not.toBeChecked()
    }

    // 0 → 2 → 1 → 0: paveikslėlis, tekstas, kryželis, žymimasis langelis
    // Paveikslėlio vietoje (paveikslėlis praleidžia paspaudimą kortelei)
    await page.getByTestId("wizard-need-weather").click({ position: { x: 40, y: 40 } })
    await page.getByTestId("wizard-need-light").getByText("Jausti šviesą").click()
    await expect(count).toHaveText("Pasirinktos funkcijos (2)")
    await expect(page.locator('[data-testid^="wizard-summary-need-"]')).toHaveText([
      /Temperatūra, drėgmė ir slėgis/,
      /Apšviestumas/,
    ])
    await page.getByRole("button", { name: "Pašalinti: Temperatūra, drėgmė ir slėgis" }).click()
    await expect(count).toHaveText("Pasirinktos funkcijos (1)")
    await expect(page.getByTestId("wizard-need-weather").getByRole("checkbox")).not.toBeChecked()
    // Fokusas pereina į likusios eilutės kryželį
    await expect(page.getByRole("button", { name: "Pašalinti: Apšviestumas" })).toBeFocused()
    await page.getByTestId("wizard-need-light").getByRole("checkbox").click()
    await expect(count).toHaveText("Pasirinktos funkcijos (0)")
    await expect(next).toBeDisabled()

    // Kelios → išvalyti → iš naujo (be dublikatų); tarpo klavišas ant langelio
    await page.getByTestId("wizard-need-distance").click()
    await page.getByTestId("wizard-need-motion").click()
    await page.getByTestId("wizard-clear-needs").click()
    await expect(count).toHaveText("Pasirinktos funkcijos (0)")
    await expect(count).toBeFocused()
    await page.getByTestId("wizard-need-climate").getByRole("checkbox").focus()
    await page.keyboard.press("Space")
    await page.getByTestId("wizard-need-servo").click()
    await expect(count).toHaveText("Pasirinktos funkcijos (2)")
    await expect(page.locator('[data-testid^="wizard-summary-need-"]')).toHaveCount(2)
    await expect(next).toBeEnabled()

    // Toliau → tas pats sąrašas suvestinėje, papildomas atsakymais
    await next.click()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Kur norite matyti rezultatą?")
    await expect(page.getByTestId("wizard-progress")).toHaveText("Klausimas 2 iš 4")
    await expect(count).toHaveText("Pasirinktos funkcijos (2)")
    await page.getByTestId("wizard-output-phone").click()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Kur įrenginys veiks?")
    await expect(page.getByTestId("wizard-summary-answers")).toContainText("Telefone")
    // Tik vienas „Toliau“ ir vienas „Atgal“
    await expect(page.getByTestId("wizard-back")).toHaveCount(1)
    await expect(next).toHaveCount(0)

    // „Atgal“ – vienu žingsniu; išnykus visoms funkcijoms grįžtama prie funkcijų klausimo
    await page.getByTestId("wizard-back").click()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Kur norite matyti rezultatą?")
    await page.getByRole("button", { name: "Pašalinti: Temperatūra ir drėgmė" }).click()
    await page.getByRole("button", { name: "Pašalinti: Svirties valdymas" }).click()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Ką įrenginys turi daryti?")
    await expect(next).toBeDisabled()

    // „Keisti“ – grįžta į projektų sąrašą
    await page.getByTestId("wizard-change-project").click()
    await expect(page.getByTestId("wizard-project-custom")).toHaveAttribute("data-current", "true")
    await expect(page.getByTestId("wizard-summary")).toHaveCount(0)
  })

  test("H: „Kitas projektas“ → pilnas rinkinys; užklausoje tik likusios funkcijos → krepšelis", async ({ page }) => {
    const sentNeeds: string[] = []
    page.on("request", (request) => {
      const body = request.postData()
      if (request.method() === "POST" && request.headers()["next-action"] && body?.includes("projectId")) {
        sentNeeds.push(body)
      }
    })
    await page.goto("/lt/configurator/vedlys?projektas=custom")
    await page.getByTestId("wizard-need-climate").click()
    await page.getByTestId("wizard-need-distance").click()
    await page.getByRole("button", { name: "Pašalinti: Atstumas" }).click()
    await page.getByTestId("wizard-next").click()
    await page.getByTestId("wizard-output-device_display").click()
    await page.getByTestId("wizard-unknown").click()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Ar jau turite šių priemonių?")
    await expect(page.getByTestId("wizard-summary-answers")).toContainText("Parinksime patys")
    await page.getByTestId("wizard-next").click()

    await expect(page.getByTestId("wizard-result")).toHaveAttribute("data-status", "complete")
    await expect(page.getByTestId("wizard-summary")).toHaveCount(0)
    expect(sentNeeds).toHaveLength(1)
    expect(sentNeeds[0]).toContain("climate")
    expect(sentNeeds[0]).not.toContain("distance")

    const itemCount = await page.getByTestId("wizard-item").count()
    await page.getByTestId("wizard-add-to-cart").click()
    await page.waitForURL("**/lt/cart")
    await expect(page.getByTestId("product-row")).toHaveCount(itemCount)
    await expect(page.getByTestId("product-kit").first()).toHaveText("Rinkinys: Kitas projektas")
  })
})
