import {
  Button,
  Checkbox,
  Drawer,
  Heading,
  Input,
  Label,
  Select,
  Switch,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { useEffect, useState, type ReactNode } from "react"
import {
  CATEGORY_LABELS,
  INTERFACE_LABELS,
  INTERFACE_TYPES,
  LED_PROTOCOL_LABELS,
  LED_PROTOCOLS,
  SPEC_CATEGORIES,
  type ComponentSpec,
  type InterfaceType,
  type LedProtocol,
  type SpecCategory,
} from "../lib/component-spec"
import {
  emptyInterface,
  emptyPowerRail,
  emptySpecForm,
  formToPayload,
  specToForm,
  type FormErrors,
  type InterfaceForm,
  type LedForm,
  type McuForm,
  type PowerRailForm,
  type ScalarNumberField,
  type SpecForm,
} from "../lib/component-spec-form"
import { sdk } from "../lib/sdk"

type Props = {
  productId: string
  /** `null` – produktas specifikacijos dar neturi, forma ją sukurs. */
  spec: ComponentSpec | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

/** Radix Select neleidžia tuščios reikšmės, todėl „nėra protokolo“ žymimas taip. */
const NO_PROTOCOL = "none"

const SCALAR_FIELD_LABELS: Record<ScalarNumberField, string> = {
  supply_voltage_min_v: "Maitinimo įtampa min. (V)",
  supply_voltage_max_v: "Maitinimo įtampa maks. (V)",
  logic_voltage_v: "Loginis lygis, išėjimai (V)",
  input_high_min_v: "VIH min., įėjimai (V)",
  current_typ_ma: "Srovė tipinė (mA)",
  current_max_ma: "Srovė maks. (mA)",
}

const MCU_FIELD_LABELS: Record<Exclude<keyof McuForm, "has_wifi" | "is_five_volt_tolerant">, string> = {
  digital_pins: "Skaitmeniniai GPIO",
  analog_inputs: "Analoginiai įėjimai (ADC)",
  analog_inputs_usable_with_wifi: "ADC su įjungtu Wi-Fi",
  pwm_pins: "PWM išėjimai",
  i2c_buses: "I2C magistralės",
  spi_buses: "SPI magistralės",
  uarts: "UART",
  io_voltage_v: "GPIO įtampa (V)",
}

/**
 * Šoninis langas techninei specifikacijai kurti ir redaguoti. Siunčia visą
 * specifikaciją (ir pilnus sąrašus), nes atnaujinimo workflow sąrašus
 * pakeičia visus (`workflows/component-spec/update-component-spec.ts`).
 */
export const ComponentSpecDrawer = ({ productId, spec, open, onOpenChange, onSaved }: Props) => {
  const [form, setForm] = useState<SpecForm>(emptySpecForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)

  // Kiekvieną kartą atidarius forma užpildoma iš naujo, kad neliktų neišsaugotų pakeitimų
  useEffect(() => {
    if (open) {
      setForm(spec ? specToForm(spec) : emptySpecForm())
      setErrors({})
    }
  }, [open, spec])

  const update = (patch: Partial<SpecForm>) => setForm((current) => ({ ...current, ...patch }))

  const save = async () => {
    const result = formToPayload(form)
    if ("errors" in result) {
      setErrors(result.errors)
      toast.error("Patikrinkite pažymėtus laukus")
      return
    }

    setErrors({})
    setSaving(true)
    try {
      if (spec) {
        await sdk.client.fetch(`/admin/component-specs/${spec.id}`, { method: "POST", body: result.payload })
      } else {
        await sdk.client.fetch("/admin/component-specs", {
          method: "POST",
          body: { ...result.payload, product_id: productId },
        })
      }
      toast.success(spec ? "Specifikacija atnaujinta" : "Specifikacija sukurta")
      onSaved()
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nepavyko išsaugoti specifikacijos")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>{spec ? "Redaguoti techninę specifikaciją" : "Sukurti techninę specifikaciją"}</Drawer.Title>
          <Drawer.Description className="sr-only">
            Šias vertes naudoja konfigūratoriaus suderinamumo taisyklės.
          </Drawer.Description>
        </Drawer.Header>

        <Drawer.Body className="flex flex-1 flex-col gap-y-8 overflow-y-auto">
          <Text size="small" className="text-ui-fg-subtle">
            Vertes imkite iš gamintojo datasheet. Tuščias skaičiaus laukas reiškia „nenurodyta“: taisyklė tokio
            parametro netikrins.
          </Text>

          <Section title="Bendra">
            <Field id="spec-category" label="Kategorija">
              <Select value={form.category} onValueChange={(value) => update({ category: value as SpecCategory })}>
                <Select.Trigger id="spec-category">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  {SPEC_CATEGORIES.map((category) => (
                    <Select.Item key={category} value={category}>
                      {CATEGORY_LABELS[category]}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </Field>
          </Section>

          <Section title="Maitinimas ir loginiai lygiai">
            <div className="grid grid-cols-2 gap-4">
              {(Object.keys(SCALAR_FIELD_LABELS) as ScalarNumberField[]).map((field) => (
                <Field key={field} id={`spec-${field}`} label={SCALAR_FIELD_LABELS[field]} error={errors[field]}>
                  <NumberInput
                    id={`spec-${field}`}
                    value={form[field]}
                    invalid={!!errors[field]}
                    onChange={(value) => update({ [field]: value } as Partial<SpecForm>)}
                  />
                </Field>
              ))}
            </div>
            <SwitchField
              id="spec-5v-tolerant"
              label="Įėjimai toleruoja 5 V signalus"
              checked={form.is_five_volt_tolerant}
              onChange={(checked) => update({ is_five_volt_tolerant: checked })}
            />
          </Section>

          <InterfacesSection
            interfaces={form.interfaces}
            errors={errors}
            onChange={(interfaces) => update({ interfaces })}
          />

          <PowerRailsSection
            rails={form.power_rails}
            errors={errors}
            onChange={(power_rails) => update({ power_rails })}
          />

          {form.category === "mcu_board" && (
            <McuSection mcu={form.mcu} errors={errors} onChange={(mcu) => update({ mcu })} />
          )}

          <LedSection
            led={form.led}
            isController={form.category === "led_controller"}
            errors={errors}
            onChange={(led) => update({ led })}
          />

          <Section title="Šaltinis">
            <Field id="spec-datasheet-url" label="Datasheet nuoroda" hint="Tuščia – rodoma kaip TODO(datasheet)">
              <Input
                id="spec-datasheet-url"
                type="url"
                value={form.datasheet_url}
                onChange={(event) => update({ datasheet_url: event.target.value })}
              />
            </Field>
            <Field id="spec-datasheet-note" label="Šaltinio skyriai" hint="Pvz., „Table 1, p. 3“">
              <Input
                id="spec-datasheet-note"
                value={form.datasheet_note}
                onChange={(event) => update({ datasheet_note: event.target.value })}
              />
            </Field>
            <Field id="spec-notes" label="Pastabos">
              <Textarea id="spec-notes" value={form.notes} onChange={(event) => update({ notes: event.target.value })} />
            </Field>
          </Section>
        </Drawer.Body>

        <Drawer.Footer>
          <Drawer.Close asChild>
            <Button variant="secondary" size="small" disabled={saving}>
              Atšaukti
            </Button>
          </Drawer.Close>
          <Button size="small" onClick={save} isLoading={saving}>
            Išsaugoti
          </Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  )
}

const InterfacesSection = ({
  interfaces,
  errors,
  onChange,
}: {
  interfaces: InterfaceForm[]
  errors: FormErrors
  onChange: (interfaces: InterfaceForm[]) => void
}) => {
  const patch = (index: number, value: Partial<InterfaceForm>) =>
    onChange(interfaces.map((iface, i) => (i === index ? { ...iface, ...value } : iface)))

  return (
    <Section
      title="Reikalingos sąsajos"
      description="Kiek ir kokių MCU kontaktų komponentas užima (R5, R6, R7)."
      onAdd={() => onChange([...interfaces, emptyInterface()])}
      addLabel="Pridėti sąsają"
    >
      {interfaces.map((iface, index) => {
        const path = `interfaces.${index}`
        return (
          <ListItem key={index} onRemove={() => onChange(interfaces.filter((_, i) => i !== index))}>
            <div className="grid grid-cols-2 gap-4">
              <Field id={`${path}.type`} label="Tipas">
                <Select value={iface.type} onValueChange={(value) => patch(index, { type: value as InterfaceType })}>
                  <Select.Trigger id={`${path}.type`}>
                    <Select.Value />
                  </Select.Trigger>
                  <Select.Content>
                    {INTERFACE_TYPES.map((type) => (
                      <Select.Item key={type} value={type}>
                        {INTERFACE_LABELS[type]}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select>
              </Field>
              <Field id={`${path}.pin_count`} label="Kontaktų sk." error={errors[`${path}.pin_count`]}>
                <NumberInput
                  id={`${path}.pin_count`}
                  value={iface.pin_count}
                  invalid={!!errors[`${path}.pin_count`]}
                  onChange={(pin_count) => patch(index, { pin_count })}
                />
              </Field>
            </div>
            {iface.type === "i2c" && (
              <>
                <Field
                  id={`${path}.i2c_addresses`}
                  label="I2C adresai"
                  hint="Pirmasis – numatytasis, pvz., „0x76, 0x77“"
                  error={errors[`${path}.i2c_addresses`]}
                >
                  <Input
                    id={`${path}.i2c_addresses`}
                    value={iface.i2c_addresses}
                    aria-invalid={!!errors[`${path}.i2c_addresses`]}
                    onChange={(event) => patch(index, { i2c_addresses: event.target.value })}
                  />
                </Field>
                <SwitchField
                  id={`${path}.selectable`}
                  label="Adresą galima pakeisti (trumpikliu / kontaktu)"
                  checked={iface.i2c_address_selectable}
                  onChange={(i2c_address_selectable) => patch(index, { i2c_address_selectable })}
                />
              </>
            )}
          </ListItem>
        )
      })}
    </Section>
  )
}

const PowerRailsSection = ({
  rails,
  errors,
  onChange,
}: {
  rails: PowerRailForm[]
  errors: FormErrors
  onChange: (rails: PowerRailForm[]) => void
}) => {
  const patch = (index: number, value: Partial<PowerRailForm>) =>
    onChange(rails.map((rail, i) => (i === index ? { ...rail, ...value } : rail)))

  return (
    <Section
      title="Suteikiami maitinimo bėgeliai"
      description="Tik plokštėms ir maitinimo šaltiniams: iš kur maitinami kiti komponentai (R2, R4)."
      onAdd={() => onChange([...rails, emptyPowerRail()])}
      addLabel="Pridėti bėgelį"
    >
      {rails.map((rail, index) => {
        const path = `power_rails.${index}`
        return (
          <ListItem key={index} onRemove={() => onChange(rails.filter((_, i) => i !== index))}>
            <div className="grid grid-cols-3 gap-4">
              <Field id={`${path}.label`} label="Pavadinimas" error={errors[`${path}.label`]}>
                <Input
                  id={`${path}.label`}
                  placeholder="5V"
                  value={rail.label}
                  aria-invalid={!!errors[`${path}.label`]}
                  onChange={(event) => patch(index, { label: event.target.value })}
                />
              </Field>
              <Field id={`${path}.voltage_v`} label="Įtampa (V)" error={errors[`${path}.voltage_v`]}>
                <NumberInput
                  id={`${path}.voltage_v`}
                  value={rail.voltage_v}
                  invalid={!!errors[`${path}.voltage_v`]}
                  onChange={(voltage_v) => patch(index, { voltage_v })}
                />
              </Field>
              <Field id={`${path}.max_current_ma`} label="Maks. srovė (mA)" error={errors[`${path}.max_current_ma`]}>
                <NumberInput
                  id={`${path}.max_current_ma`}
                  value={rail.max_current_ma}
                  invalid={!!errors[`${path}.max_current_ma`]}
                  onChange={(max_current_ma) => patch(index, { max_current_ma })}
                />
              </Field>
            </div>
          </ListItem>
        )
      })}
    </Section>
  )
}

const McuSection = ({
  mcu,
  errors,
  onChange,
}: {
  mcu: McuForm
  errors: FormErrors
  onChange: (mcu: McuForm) => void
}) => (
  <Section title="Mikrovaldiklio galimybės" description="Kontaktų ir magistralių biudžetas (R3, R6, R7).">
    <div className="grid grid-cols-2 gap-4">
      {(Object.keys(MCU_FIELD_LABELS) as (keyof typeof MCU_FIELD_LABELS)[]).map((field) => (
        <Field
          key={field}
          id={`mcu.${field}`}
          label={MCU_FIELD_LABELS[field]}
          error={errors[`mcu.${field}`]}
          hint={field === "analog_inputs_usable_with_wifi" ? "Tuščia – Wi-Fi ADC neriboja" : undefined}
        >
          <NumberInput
            id={`mcu.${field}`}
            value={mcu[field]}
            invalid={!!errors[`mcu.${field}`]}
            onChange={(value) => onChange({ ...mcu, [field]: value })}
          />
        </Field>
      ))}
    </div>
    <SwitchField
      id="mcu.has_wifi"
      label="Turi Wi-Fi"
      checked={mcu.has_wifi}
      onChange={(has_wifi) => onChange({ ...mcu, has_wifi })}
    />
    <SwitchField
      id="mcu.is_five_volt_tolerant"
      label="GPIO toleruoja 5 V"
      checked={mcu.is_five_volt_tolerant}
      onChange={(is_five_volt_tolerant) => onChange({ ...mcu, is_five_volt_tolerant })}
    />
  </Section>
)

const LedSection = ({
  led,
  isController,
  errors,
  onChange,
}: {
  led: LedForm
  isController: boolean
  errors: FormErrors
  onChange: (led: LedForm) => void
}) => {
  const toggleProtocol = (protocol: LedProtocol, checked: boolean) =>
    onChange({
      ...led,
      supportedProtocols: checked
        ? [...led.supportedProtocols, protocol]
        : led.supportedProtocols.filter((item) => item !== protocol),
    })

  return (
    <Section title="LED parametrai" description="Juostoms ir LED valdikliams (R9).">
      <Field id="led.protocol" label="Juostos protokolas">
        <Select
          value={led.ledProtocol || NO_PROTOCOL}
          onValueChange={(value) =>
            onChange({ ...led, ledProtocol: value === NO_PROTOCOL ? "" : (value as LedProtocol) })
          }
        >
          <Select.Trigger id="led.protocol">
            <Select.Value />
          </Select.Trigger>
          <Select.Content>
            <Select.Item value={NO_PROTOCOL}>Ne LED juosta</Select.Item>
            {LED_PROTOCOLS.map((protocol) => (
              <Select.Item key={protocol} value={protocol}>
                {LED_PROTOCOL_LABELS[protocol]}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
      </Field>
      {led.ledProtocol && (
        <SwitchField
          id="led.per-meter"
          label="Parduodama metrais (srovė nurodyta 1 m)"
          checked={led.perMeter}
          onChange={(perMeter) => onChange({ ...led, perMeter })}
        />
      )}

      {isController && (
        <>
          <div className="flex flex-col gap-y-2">
            <Label size="small" weight="plus">
              Valdomi protokolai
            </Label>
            {LED_PROTOCOLS.map((protocol) => (
              <div key={protocol} className="flex items-center gap-x-2">
                <Checkbox
                  id={`led.supported.${protocol}`}
                  checked={led.supportedProtocols.includes(protocol)}
                  onCheckedChange={(checked) => toggleProtocol(protocol, checked === true)}
                />
                <Label htmlFor={`led.supported.${protocol}`} size="small">
                  {LED_PROTOCOL_LABELS[protocol]}
                </Label>
              </div>
            ))}
          </div>
          <Field
            id="led.output-current"
            label="Išėjimo srovės riba (mA)"
            hint="Tuščia – juostos srovė per valdiklį neteka (tik duomenų signalas)"
            error={errors["led.outputCurrentMaxMa"]}
          >
            <NumberInput
              id="led.output-current"
              value={led.outputCurrentMaxMa}
              invalid={!!errors["led.outputCurrentMaxMa"]}
              onChange={(outputCurrentMaxMa) => onChange({ ...led, outputCurrentMaxMa })}
            />
          </Field>
        </>
      )}
    </Section>
  )
}

const Section = ({
  title,
  description,
  onAdd,
  addLabel,
  children,
}: {
  title: string
  description?: string
  onAdd?: () => void
  addLabel?: string
  children: ReactNode
}) => (
  <section className="flex flex-col gap-y-4">
    <div className="flex items-start justify-between gap-x-4">
      <div>
        <Heading level="h3">{title}</Heading>
        {description && (
          <Text size="small" className="text-ui-fg-subtle">
            {description}
          </Text>
        )}
      </div>
      {onAdd && (
        <Button type="button" variant="secondary" size="small" onClick={onAdd}>
          {addLabel}
        </Button>
      )}
    </div>
    {children}
  </section>
)

const ListItem = ({ onRemove, children }: { onRemove: () => void; children: ReactNode }) => (
  <div className="flex flex-col gap-y-4 rounded-lg border border-ui-border-base p-4">
    {children}
    <div className="flex justify-end">
      <Button type="button" variant="transparent" size="small" onClick={onRemove}>
        Šalinti
      </Button>
    </div>
  </div>
)

const Field = ({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) => (
  <div className="flex flex-col gap-y-1.5">
    <Label htmlFor={id} size="small" weight="plus">
      {label}
    </Label>
    {children}
    {hint && !error && (
      <Text size="xsmall" className="text-ui-fg-subtle">
        {hint}
      </Text>
    )}
    {error && (
      <Text size="xsmall" className="text-ui-fg-error">
        {error}
      </Text>
    )}
  </div>
)

/** Tekstinis laukas skaičiui: leidžia kablelį ir tuščią reikšmę (= nenurodyta). */
const NumberInput = ({
  id,
  value,
  invalid,
  onChange,
}: {
  id: string
  value: string
  invalid: boolean
  onChange: (value: string) => void
}) => (
  <Input
    id={id}
    inputMode="decimal"
    value={value}
    aria-invalid={invalid}
    onChange={(event) => onChange(event.target.value)}
  />
)

const SwitchField = ({
  id,
  label,
  checked,
  onChange,
}: {
  id: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) => (
  <div className="flex items-center gap-x-2">
    <Switch id={id} checked={checked} onCheckedChange={onChange} />
    <Label htmlFor={id} size="small">
      {label}
    </Label>
  </div>
)
