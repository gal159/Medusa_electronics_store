import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  addToCartWorkflow,
  completeCartWorkflow,
  createCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
  createProductsWorkflow,
  updateRegionsWorkflow,
} from "@medusajs/medusa/core-flows"
import { COMPONENT_SPECS } from "../../src/lib/component-spec-data"
import { toComponentSpecInput } from "../../src/scripts/seed-component-specs"
import { createComponentSpecWorkflow } from "../../src/workflows/component-spec"
import { assertCartKitsOrderable } from "../../src/workflows/hooks/validate-cart-kits"
import { createKitWorkflow } from "../../src/workflows/kit/create-kit"
import { createFixtures, FIXTURE_HANDLES, UNSPECIFIED_HANDLE, type Fixtures } from "./fixtures"

jest.setTimeout(120 * 1000)

/** Laukia asinchroninio įvykio (pvz., prenumeratoriaus) iki `timeoutMs`. */
async function waitFor(condition: () => Promise<boolean>, timeoutMs = 10_000, stepMs = 200) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await condition()) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, stepMs))
  }
}

/**
 * Integraciniai API testai (FR-2, FR-3, FR-5, FR-8, FR-9, FR-10, FR-11, FR-14, FR-15, NFR-2, NFR-3).
 * Paleidžiama tikra Medusa aplikacija su testine DB.
 */
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let fx: Fixtures

    beforeAll(async () => {
      fx = await createFixtures(getContainer())
    })

    const v = (handle: string) => fx.variantByHandle[handle]

    describe("Rinkinio vedlys (FR-15)", () => {
      it("GET /store/kit-wizard grąžina projektų idėjas", async () => {
        const res = await api.get("/store/kit-wizard", fx.storeHeaders)

        expect(res.status).toBe(200)
        expect(res.data.projects.map((project: { id: string }) => project.id)).toContain("weather-station")
        expect(res.data.need_options.length).toBeGreaterThan(0)
      })

      it("oro stotelė: rinkinys iš DB katalogo, kurį /store/kits/validate patvirtina kaip užsakomą", async () => {
        const res = await api.post("/store/kit-wizard/recommend", { projectId: "weather-station" }, fx.storeHeaders)

        expect(res.status).toBe(200)
        const { recommendation } = res.data
        expect(recommendation.status).toBe("complete")
        expect(recommendation.items.map((item: { handle: string }) => item.handle)).toEqual(
          expect.arrayContaining(["bme280-modulis-3v3", "ssd1306-oled-0-96"])
        )

        // Tas pats rinkinys per įprastą patikros kelią (variantų id iš DB)
        const validation = await api.post(
          "/store/kits/validate",
          {
            items: recommendation.items.map((item: { variantId: string; quantity: number }) => ({
              variant_id: item.variantId,
              quantity: item.quantity,
            })),
          },
          fx.storeHeaders
        )
        expect(validation.data.report.isOrderable).toBe(true)
        expect(validation.data.report.summary).toEqual(recommendation.report.summary)
      })

      it("NFR-2: nežinomas projektas ir per ilga juosta → 400", async () => {
        const unknown = await api
          .post("/store/kit-wizard/recommend", { projectId: "robot" }, fx.storeHeaders)
          .catch((error) => error.response)
        const tooLong = await api
          .post("/store/kit-wizard/recommend", { projectId: "led-lighting", led: { lengthM: 500 } }, fx.storeHeaders)
          .catch((error) => error.response)

        expect(unknown.status).toBe(400)
        expect(tooLong.status).toBe(400)
      })
    })

    describe("POST /store/kits/validate", () => {
      it("ESP32 + HC-SR04: R3 klaida, rinkinys neužsakomas", async () => {
        const res = await api.post(
          "/store/kits/validate",
          { items: [{ variant_id: v("esp32-devkit-v1"), quantity: 1 }, { variant_id: v("hc-sr04"), quantity: 1 }] },
          fx.storeHeaders
        )

        expect(res.status).toBe(200)
        expect(res.data.report.isOrderable).toBe(false)
        expect(res.data.report.results.find((r: { ruleId: string }) => r.ruleId === "R3").severity).toBe("error")
        expect(res.data.unspecified_variant_ids).toEqual([])
      })

      it("Pico + BME280 + SSD1306: be klaidų", async () => {
        const res = await api.post(
          "/store/kits/validate",
          {
            items: ["raspberry-pi-pico", "bme280-modulis-3v3", "ssd1306-oled-0-96"].map((handle) => ({
              variant_id: v(handle),
              quantity: 1,
            })),
          },
          fx.storeHeaders
        )

        expect(res.data.report.summary.errors).toBe(0)
        expect(res.data.report.isOrderable).toBe(true)
      })

      it("NFR-2: tuščias sąrašas ir neigiamas kiekis → 400", async () => {
        const empty = await api
          .post("/store/kits/validate", { items: [] }, fx.storeHeaders)
          .catch((error) => error.response)
        const negative = await api
          .post("/store/kits/validate", { items: [{ variant_id: v("hc-sr04"), quantity: -1 }] }, fx.storeHeaders)
          .catch((error) => error.response)

        expect(empty.status).toBe(400)
        expect(negative.status).toBe(400)
      })

      it("NFR-3: be publishable key → klaida", async () => {
        const res = await api
          .post("/store/kits/validate", { items: [{ variant_id: v("hc-sr04"), quantity: 1 }] })
          .catch((error) => error.response)
        expect(res.status).toBeGreaterThanOrEqual(400)
      })

      it("nežinomas variantas grąžinamas atskirai, patikra nelūžta", async () => {
        const res = await api.post(
          "/store/kits/validate",
          { items: [{ variant_id: "variant_nera", quantity: 1 }] },
          fx.storeHeaders
        )
        expect(res.data.unknown_variant_ids).toEqual(["variant_nera"])
      })
    })

    describe("GET /store/component-specs (FR-2)", () => {
      it("BME280: specifikacija su I2C adresais ir datasheet nuoroda", async () => {
        const res = await api.get(
          `/store/component-specs?product_id=${fx.productByHandle["bme280-modulis-3v3"]}`,
          fx.storeHeaders
        )

        expect(res.status).toBe(200)
        const spec = res.data.component_spec
        expect(spec.category).toBe("sensor")
        expect(spec.supply_voltage_max_v).toBeCloseTo(3.6)
        expect(spec.is_five_volt_tolerant).toBe(false)
        expect(spec.interfaces[0]).toMatchObject({ type: "i2c", i2c_addresses: [0x76, 0x77] })
        expect(spec.datasheet_url).toContain("bst-bme280-ds002")
        // Vidiniai laukai pirkėjui negrąžinami
        expect(spec.created_at).toBeUndefined()
      })

      it("nežinomas produktas → component_spec: null, ne klaida", async () => {
        const res = await api.get("/store/component-specs?product_id=prod_nera", fx.storeHeaders)
        expect(res.status).toBe(200)
        expect(res.data.component_spec).toBeNull()
      })

      it("NFR-2: be product_id → 400", async () => {
        const res = await api.get("/store/component-specs", fx.storeHeaders).catch((error) => error.response)
        expect(res.status).toBe(400)
      })

      it("NFR-3: be publishable key → klaida", async () => {
        const res = await api
          .get(`/store/component-specs?product_id=${fx.productByHandle["hc-sr04"]}`)
          .catch((error) => error.response)
        expect(res.status).toBeGreaterThanOrEqual(400)
      })
    })

    describe("/store/kits", () => {
      it("išsaugo rinkinį su eilutėmis ir paskutine patikra", async () => {
        const created = await api.post(
          "/store/kits",
          {
            name: "Robotas",
            items: [{ variant_id: v("arduino-uno-r3"), quantity: 1 }, { variant_id: v("28byj-48-uln2003"), quantity: 3 }],
          },
          fx.storeHeaders
        )

        expect(created.status).toBe(201)
        expect(created.data.kit.status).toBe("draft")

        const fetched = await api.get(`/store/kits/${created.data.kit.id}`, fx.storeHeaders)
        expect(fetched.data.kit.items).toHaveLength(2)
        expect(fetched.data.kit.last_validation.summary.errors).toBe(1)
      })

      it("FR-10: krepšelis su klaidingu rinkiniu blokuojamas, su geru – ne", async () => {
        const container = getContainer()
        const makeCart = async (kitId: string, handles: Array<[string, number]>) => {
          const { result: cart } = await createCartWorkflow(container).run({
            input: { region_id: fx.regionId, sales_channel_id: fx.salesChannelId, currency_code: "eur" },
          })
          await addToCartWorkflow(container).run({
            input: {
              cart_id: cart.id,
              items: handles.map(([handle, quantity]) => ({
                variant_id: v(handle),
                quantity,
                metadata: { kit_id: kitId, kit_name: kitId },
              })),
            },
          })
          return cart.id
        }

        const badCart = await makeCart("kit_blogas", [["arduino-uno-r3", 1], ["28byj-48-uln2003", 3]])
        const goodCart = await makeCart("kit_geras", [["raspberry-pi-pico", 1], ["bme280-modulis-3v3", 1]])

        await expect(assertCartKitsOrderable(container, badCart)).rejects.toThrow(/R4/)
        await expect(assertCartKitsOrderable(container, goodCart)).resolves.toBeUndefined()
      })
    })

    describe("/admin/component-specs", () => {
      it("NFR-3: be autentifikacijos → 401", async () => {
        const res = await api.get("/admin/component-specs").catch((error) => error.response)
        expect(res.status).toBe(401)
      })

      it("grąžina produkto specifikaciją su vaikiniais įrašais", async () => {
        const res = await api.get(
          `/admin/component-specs?product_id=${fx.productByHandle["esp32-devkit-v1"]}`,
          fx.adminHeaders
        )

        const spec = res.data.component_specs[0]
        expect(spec.category).toBe("mcu_board")
        expect(spec.mcu.io_voltage_v).toBeCloseTo(3.3)
        expect(spec.power_rails).toHaveLength(2)
      })

      it("regresija: atnaujinus tik notes, kiti laukai nepakinta", async () => {
        const list = await api.get(
          `/admin/component-specs?product_id=${fx.productByHandle["hc-sr04"]}`,
          fx.adminHeaders
        )
        const before = list.data.component_specs[0]

        const res = await api.post(`/admin/component-specs/${before.id}`, { notes: "testas" }, fx.adminHeaders)

        expect(res.data.component_spec.notes).toBe("testas")
        expect(res.data.component_spec.datasheet_url).toBe(before.datasheet_url)
        expect(res.data.component_spec.is_five_volt_tolerant).toBe(true)
        expect(res.data.component_spec.interfaces).toHaveLength(1)
      })

      it("NFR-2: min > max atmetama su 400", async () => {
        const res = await api
          .post(
            "/admin/component-specs",
            { product_id: "x", category: "sensor", supply_voltage_min_v: 5, supply_voltage_max_v: 3 },
            fx.adminHeaders
          )
          .catch((error) => error.response)
        expect(res.status).toBe(400)
      })

      it("taisyklių sąrašas admin'ui", async () => {
        const res = await api.get("/admin/compatibility/rules", fx.adminHeaders)
        expect(res.data.rules.map((rule: { id: string }) => rule.id)).toEqual([
          "R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10",
        ])
      })
    })

    describe("NFR-2: įvesties ribinės reikšmės (POST /store/kits/validate)", () => {
      const status = async (items: unknown[]) =>
        (await api.post("/store/kits/validate", { items }, fx.storeHeaders).catch((error) => error.response)).status
      const lines = (count: number) =>
        Array.from({ length: count }, (_, index) => ({
          variant_id: v(FIXTURE_HANDLES[index % FIXTURE_HANDLES.length]),
          quantity: 1,
        }))

      it("eilučių skaičius: 0 → 400, 1 → 200, 50 → 200, 51 → 400", async () => {
        expect(await status(lines(0))).toBe(400)
        expect(await status(lines(1))).toBe(200)
        expect(await status(lines(50))).toBe(200)
        expect(await status(lines(51))).toBe(400)
      })

      it("kiekis: 0 → 400, 1 → 200, 100 → 200, 101 → 400, 1,5 → 400", async () => {
        const withQuantity = (quantity: number) => [{ variant_id: v("hc-sr04"), quantity }]
        expect(await status(withQuantity(0))).toBe(400)
        expect(await status(withQuantity(1))).toBe(200)
        expect(await status(withQuantity(100))).toBe(200)
        expect(await status(withQuantity(101))).toBe(400)
        expect(await status(withQuantity(1.5))).toBe(400)
      })
    })

    describe("NFR-3: specifikacijos keitimo prieigos kontrolė", () => {
      it("be autorizacijos ir tik su viešuoju raktu → 401; su administratoriaus teisėmis → 200", async () => {
        const list = await api.get(
          `/admin/component-specs?product_id=${fx.productByHandle["bme280-modulis-3v3"]}`,
          fx.adminHeaders
        )
        const spec = list.data.component_specs[0]
        const url = `/admin/component-specs/${spec.id}`
        const body = { notes: "NFR-3" }

        const before = (await api.get(url, fx.adminHeaders)).data.component_spec

        const anonymous = await api.post(url, body).catch((error) => error.response)
        const publishableOnly = await api.post(url, body, fx.storeHeaders).catch((error) => error.response)
        const anonymousDelete = await api.delete(url).catch((error) => error.response)
        expect(anonymous.status).toBe(401)
        expect(publishableOnly.status).toBe(401)
        expect(anonymousDelete.status).toBe(401)

        // Po neautorizuotų bandymų specifikacija lygiai tokia pati (nepakeista ir nepašalinta)
        const afterRejected = (await api.get(url, fx.adminHeaders)).data.component_spec
        expect(afterRejected).toEqual(before)

        // Tas pats keitimas su administratoriaus teisėmis įvyksta
        const admin = await api.post(url, body, fx.adminHeaders)
        expect(admin.status).toBe(200)
        expect(admin.data.component_spec.notes).toBe("NFR-3")
      })
    })

    describe("NFR-4: rezultatų pastovumas", () => {
      it("tas pats rinkinys 10 kartų → identiški pranešimai, jų eiliškumas ir isOrderable", async () => {
        // Rinkinys su visų trijų lygių išvadomis: R3 ir R4 klaidos, R5 įspėjimas
        const items = [
          { variant_id: v("arduino-uno-r3"), quantity: 1 },
          { variant_id: v("bme280-modulis-3v3"), quantity: 2 },
          { variant_id: v("28byj-48-uln2003"), quantity: 3 },
        ]
        const runs = []
        for (let run = 0; run < 10; run++) {
          const res = await api.post("/store/kits/validate", { items }, fx.storeHeaders)
          runs.push(res.data.report)
        }

        const first = runs[0]
        expect(first.isOrderable).toBe(false)
        expect(new Set(first.results.map((result: { severity: string }) => result.severity))).toEqual(
          new Set(["error", "warning", "info"])
        )
        for (const report of runs.slice(1)) {
          expect(report.results).toEqual(first.results)
          expect(report.summary).toEqual(first.summary)
          expect(report.isOrderable).toBe(first.isOrderable)
        }
      })
    })

    describe("FR-3: specifikacijos pakeitimas ir pašalinimas veikia kitą patikrą", () => {
      it("28BYJ-48 srovė 215 → 300 mA: R4 įspėjimas virsta klaida; pašalinus specifikaciją prekė neįvertinta", async () => {
        // Atskira prekė, kad pakeitimai nepaveiktų kitų testų
        const { result: [product] } = await createProductsWorkflow(getContainer()).run({
          input: {
            products: [
              {
                title: "28BYJ-48 (FR-3 testas)",
                handle: "fr3-28byj-48",
                status: ProductStatus.PUBLISHED,
                sales_channels: [{ id: fx.salesChannelId }],
                options: [{ title: "Variantas", values: ["Standartinis"] }],
                variants: [
                  {
                    title: "Standartinis",
                    manage_inventory: false,
                    options: { Variantas: "Standartinis" },
                    prices: [{ amount: 10, currency_code: "eur" }],
                  },
                ],
              },
            ],
          },
        })
        const { result: spec } = await createComponentSpecWorkflow(getContainer()).run({
          input: { product_id: product.id, ...toComponentSpecInput(COMPONENT_SPECS["28byj-48-uln2003"]) },
        })
        const specId = spec.id
        const motorVariant = product.variants[0].id
        const validate = () =>
          api.post(
            "/store/kits/validate",
            { items: [{ variant_id: v("arduino-uno-r3"), quantity: 1 }, { variant_id: motorVariant, quantity: 2 }] },
            fx.storeHeaders
          )
        const r4 = (res: { data: { report: { results: Array<{ ruleId: string; severity: string; message: string }> } } }) =>
          res.data.report.results.find((result) => result.ruleId === "R4")

        // 2 × 215 mA = 430 mA iš 500 mA (86 %) → įspėjimas
        const before = await validate()
        expect(r4(before)?.severity).toBe("warning")

        // Administratorius pakeičia srovę: 2 × 300 mA = 600 mA > 500 mA → klaida
        await api.post(`/admin/component-specs/${specId}`, { current_max_ma: 300 }, fx.adminHeaders)
        const updated = await validate()
        expect(r4(updated)?.severity).toBe("error")
        expect(r4(updated)?.message).toContain("600 mA")

        // Pašalinta specifikacija nebenaudojama: prekė grąžinama kaip neįvertinta, R4 nebėra
        await api.delete(`/admin/component-specs/${specId}`, fx.adminHeaders)
        const deleted = await validate()
        expect(r4(deleted)).toBeUndefined()
        expect(deleted.data.unspecified_variant_ids).toEqual([motorVariant])
      })
    })

    describe("FR-14: prekė be specifikacijos", () => {
      it("įvardijama atskirai ir nepatenka į taisyklių išvadas", async () => {
        const unspecified = v(UNSPECIFIED_HANDLE)
        const res = await api.post(
          "/store/kits/validate",
          {
            items: [
              { variant_id: v("esp32-devkit-v1"), quantity: 1 },
              { variant_id: v("hc-sr04"), quantity: 1 },
              { variant_id: unspecified, quantity: 1 },
            ],
          },
          fx.storeHeaders
        )

        expect(res.status).toBe(200)
        expect(res.data.unspecified_variant_ids).toEqual([unspecified])
        expect(res.data.unknown_variant_ids).toEqual([])
        // Klaidos lieka (R3 dėl HC-SR04), bet nė viena nesusieta su neįvertinta preke
        expect(res.data.report.summary.errors).toBe(1)
        for (const result of res.data.report.results) {
          expect(result.involvedItemIds).not.toContain(unspecified)
        }
      })
    })

    describe("Užsakymas ir rinkiniai (FR-9, FR-11)", () => {
      const createKit = async (name: string, items: Array<[string, number]>, customerId: string | null) => {
        const { result } = await createKitWorkflow(getContainer()).run({
          input: {
            name,
            customer_id: customerId,
            items: items.map(([handle, quantity]) => ({ variant_id: v(handle), quantity })),
          },
        })
        return result.kit.id
      }

      const createCart = async () => {
        const { result: cart } = await createCartWorkflow(getContainer()).run({
          input: {
            region_id: fx.regionId,
            sales_channel_id: fx.salesChannelId,
            currency_code: "eur",
            email: "pirkejas@test.lt",
          },
        })
        return cart.id
      }

      const kitLines = async (cartId: string) => {
        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
        const { data: [cart] } = await query.graph({
          entity: "cart",
          fields: ["items.variant_id", "items.quantity", "items.metadata"],
          filters: { id: cartId },
        })
        return cart.items.map((item) => ({
          variantId: item?.variant_id,
          quantity: item?.quantity,
          kitId: (item?.metadata as Record<string, unknown> | null)?.kit_id,
        }))
      }

      it("FR-9: du rinkiniai su ta pačia preke – kiekviena eilutė priklauso savo rinkiniui", async () => {
        const kitA = await createKit("Oro stotelė", [["raspberry-pi-pico", 1], ["bme280-modulis-3v3", 1]], null)
        const kitB = await createKit("Dvi stotelės", [["esp32-devkit-v1", 1], ["bme280-modulis-3v3", 2]], null)
        const cartId = await createCart()

        await api.post(`/store/kits/${kitA}/add-to-cart`, { cart_id: cartId }, fx.storeHeaders)
        await api.post(`/store/kits/${kitB}/add-to-cart`, { cart_id: cartId }, fx.storeHeaders)

        const bme280 = (await kitLines(cartId)).filter((line) => line.variantId === v("bme280-modulis-3v3"))
        expect(bme280).toHaveLength(2)
        expect(bme280).toEqual(
          expect.arrayContaining([
            { variantId: v("bme280-modulis-3v3"), quantity: 1, kitId: kitA },
            { variantId: v("bme280-modulis-3v3"), quantity: 2, kitId: kitB },
          ])
        )
      })

      it("FR-11: užsakytas rinkinys tampa ordered, kitas to paties pirkėjo rinkinys nepasikeičia", async () => {
        const container = getContainer()
        const [customer] = await container
          .resolve(Modules.CUSTOMER)
          .createCustomers([{ email: "fr11@test.lt" }])
        const ordered = await createKit("Užsakomas", [["raspberry-pi-pico", 1], ["bme280-modulis-3v3", 1]], customer.id)
        const other = await createKit("Lieka išsaugotas", [["esp32-devkit-v1", 1], ["bme280-modulis-3v3", 1]], customer.id)

        // Sisteminis mokėjimo teikėjas (be tikro mokėjimo) testų regionui
        await updateRegionsWorkflow(container).run({
          input: { selector: { id: fx.regionId }, update: { payment_providers: ["pp_system_default"] } },
        })
        const cartId = await createCart()
        await api.post(`/store/kits/${ordered}/add-to-cart`, { cart_id: cartId }, fx.storeHeaders)
        const { result: paymentCollection } = await createPaymentCollectionForCartWorkflow(container).run({
          input: { cart_id: cartId },
        })
        await createPaymentSessionsWorkflow(container).run({
          input: { payment_collection_id: paymentCollection.id, provider_id: "pp_system_default" },
        })

        await completeCartWorkflow(container).run({ input: { id: cartId } })

        // Būseną keičia `order.placed` prenumeratorius, todėl laukiama, kol jis suveiks
        const statusOf = async (kitId: string) =>
          (await api.get(`/store/kits/${kitId}`, fx.storeHeaders)).data.kit.status
        await waitFor(async () => (await statusOf(ordered)) === "ordered")

        expect(await statusOf(ordered)).toBe("ordered")
        expect(await statusOf(other)).toBe("validated")
      })
    })

    describe("/store/kit-presets", () => {
      it("grąžina LED rinkinio šabloną su pozicijomis", async () => {
        const res = await api.get("/store/kit-presets", fx.storeHeaders)
        const led = res.data.presets.find((preset: { id: string }) => preset.id === "led-rinkinys")
        expect(led).toBeDefined()
        expect(led.slots.map((slot: { key: string }) => slot.key)).toEqual(["psu", "controller", "strip", "sensors"])
      })
    })
  },
})
