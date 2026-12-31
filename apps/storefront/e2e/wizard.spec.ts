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
})
