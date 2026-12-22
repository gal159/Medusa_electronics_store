/**
 * Poreikis → katalogo kandidatai. Kandidatų tvarka yra pirmenybė: kai
 * variklis kelis rinkinius įvertina vienodai, laimi ankstesnis kandidatas.
 * Ar kandidatas tinka konkrečiam rinkiniui, sprendžia ne ši lentelė, o
 * variklis (R1–R10).
 *
 * Čia ir projects.ts yra vedlio „domeno žinios“: pakeitus katalogą, keičiama
 * tik ši lentelė.
 */
import {
  BREADBOARD_HANDLE,
  JUMPER_WIRES_HANDLE,
  LED_DIMMER_HANDLE,
  LED_PIXEL_CONTROLLER_HANDLE,
  USB_CABLE_HANDLE,
} from "../engine/catalog-handles"
import type { NeedId, OwnedItem } from "./types"

/**
 * Mikrovaldiklių pirmenybė. Uno pirmas, nes tai populiariausia plokštė
 * pradedantiesiems; Wi-Fi poreikį patenkina tik ESP32 (`mcu.hasWifi`).
 */
export const MCU_CANDIDATES = ["arduino-uno-r3", "esp32-devkit-v1", "raspberry-pi-pico", "arduino-nano"]

export const NEED_CANDIDATES: Record<NeedId, string[]> = {
  // Oro stotelė žada ir slėgį: jį matuoja tik BME280
  weather: ["bme280-modulis-3v3"],
  // BME280 pirmas: matuoja ir slėgį; DHT22 – jei BME280 rinkinyje sukeltų klaidų
  climate: ["bme280-modulis-3v3", "dht22-am2302"],
  water_temp: ["ds18b20-waterproof"],
  distance: ["hc-sr04"],
  motion: ["pir-hc-sr501"],
  light: ["bh1750"],
  orientation: ["mpu-6050-gy-521"],
  servo: ["sg90-servo"],
  stepper: ["28byj-48-uln2003"],
  relay: ["reles-modulis-1-kanalo"],
}

export const DISPLAY_CANDIDATES: Record<"oled" | "lcd", string[]> = {
  oled: ["ssd1306-oled-0-96"],
  lcd: ["lcd-1602-i2c"],
}

/**
 * LED juostos pagal tankį. 60 LED/m turi dvi: 5 V WS2812B (pirmenybė) ir
 * 12 V WS2811, kuriai reikia mažesnės srovės ilgiems ruožams. Kuri tinka,
 * nusprendžia R4 pagal juostos ilgį ir maitinimo šaltinio variantus.
 */
export const ADDRESSABLE_STRIPS: Record<"30" | "60" | "144", string[]> = {
  "30": ["ws2812b-juosta-30-led-m"],
  "60": ["ws2812b-juosta-1m", "ws2811-juosta-12v"],
  "144": ["ws2812b-juosta-144-led-m"],
}

/** Vientisos vienos spalvos juostos: 12 V pirmenybė, 24 V – ilgiems ruožams (mažesnė srovė). */
export const COB_STRIPS = ["cob-juosta-12v", "cob-juosta-24v"]

export const LED_CONTROLLER_BY_CONTROL = {
  phone: LED_PIXEL_CONTROLLER_HANDLE,
  dimmer: LED_DIMMER_HANDLE,
} as const

/** Ką naudotojas pažymėjo „Jau turiu“ → katalogo prekė, kurios nebereikia. */
export const OWNED_ITEM_HANDLES: Record<OwnedItem, string> = {
  breadboard: BREADBOARD_HANDLE,
  jumper_wires: JUMPER_WIRES_HANDLE,
  usb_cable: USB_CABLE_HANDLE,
}

/**
 * „Kam to reikia“ paprasta kalba (rezultato ekranui). Be techninių terminų:
 * juos tikrina testas `texts.unit.spec.ts`.
 */
export const ITEM_REASONS: Record<string, string> = {
  "arduino-uno-r3": "Įrenginio „smegenys“: pagal jūsų įkeltą programą skaito jutiklius ir valdo kitas dalis. Populiariausia plokštė pradedantiesiems.",
  "esp32-devkit-v1": "Įrenginio „smegenys“ su Wi‑Fi: gali siųsti duomenis į telefoną ar kompiuterį namų tinkle.",
  "raspberry-pi-pico": "Įrenginio „smegenys“: maža plokštė, kurią galima maitinti ir iš baterijos.",
  "arduino-nano": "Įrenginio „smegenys“: maža plokštė, įstatoma tiesiai į maketavimo plokštę.",
  "bme280-modulis-3v3": "Matuoja temperatūrą, drėgmę ir oro slėgį.",
  "dht22-am2302": "Matuoja temperatūrą ir drėgmę.",
  "ds18b20-waterproof": "Vandeniui atsparus temperatūros jutiklis ant laido: tinka skysčiams ir lauko temperatūrai.",
  "hc-sr04": "Matuoja atstumą iki kliūties garso bangomis.",
  "pir-hc-sr501": "Pastebi judantį žmogų ar gyvūną pagal šilumą.",
  bh1750: "Matuoja, kiek aplink šviesu.",
  "mpu-6050-gy-521": "Jaučia pakrypimą, pasisukimą ir sukrėtimus.",
  "sg90-servo": "Mažas variklis, kuris pasuka svirtį į nurodytą padėtį.",
  "28byj-48-uln2003": "Lėtai ir tiksliai sukantis variklis su valdymo plokštele.",
  "reles-modulis-1-kanalo":
    "Elektroninis jungiklis kitam žemos įtampos prietaisui įjungti. 230 V prietaisus jungti tik specialistui.",
  "ssd1306-oled-0-96": "Mažas ryškus ekranas skaičiams ir tekstui rodyti.",
  "lcd-1602-i2c": "Tekstinis ekranas: dvi eilutės po 16 simbolių.",
  "ws2812b-juosta-30-led-m": "Šviesos juosta: kiekvienas taškas gali šviesti savo spalva; 30 taškų metre, matyti atskiri taškai.",
  "ws2812b-juosta-1m": "Šviesos juosta: kiekvienas taškas gali šviesti savo spalva; 60 taškų metre.",
  "ws2812b-juosta-144-led-m": "Šviesos juosta: kiekvienas taškas gali šviesti savo spalva; 144 taškai metre, šviesa beveik vientisa.",
  "ws2811-juosta-12v": "Spalvota juosta su efektais 12 V maitinimui: tinka ilgesniems ruožams; spalva keičiasi grupėmis po 3 taškus.",
  "cob-juosta-12v": "Vientisa vienos spalvos šviesos linija be matomų taškų.",
  "cob-juosta-24v": "Vientisa vienos spalvos šviesos linija be matomų taškų, skirta ilgesniems ruožams.",
  [LED_PIXEL_CONTROLLER_HANDLE]: "Juostos valdiklis: spalvas ir efektus valdote telefono programėle, programuoti nereikia.",
  [LED_DIMMER_HANDLE]: "Ryškumo reguliatorius vienos spalvos juostai, programuoti nereikia.",
  "led-maitinimo-saltinis-5v": "Maitinimo blokas juostai, jungiamas į elektros lizdą; galia parinkta pagal juostos ilgį.",
  "led-maitinimo-saltinis-12v": "Maitinimo blokas juostai, jungiamas į elektros lizdą; galia parinkta pagal juostos ilgį.",
  "led-maitinimo-saltinis-24v": "Maitinimo blokas juostai, jungiamas į elektros lizdą; galia parinkta pagal juostos ilgį.",
  "maitinimo-adapteris-9v-1a": "Maitinimo adapteris: įrenginys veiks prijungtas prie elektros lizdo.",
  "18650-laikiklis-tp4056": "Baterijos laikiklis su įkrovimo moduliu: įrenginys veiks be laido.",
  "mb102-breadboard-maitinimas":
    "Papildomas maitinimo modulis galingesnėms dalims (pvz., varikliams): kompiuterio USB jų neištemptų.",
  "lygiu-keitiklis-bss138-4ch":
    "Signalų tiltelis: saugo valdiklį, kai jutiklis siunčia aukštesnės įtampos signalą, nei valdiklis saugiai priima.",
  "lygiu-keitiklis-txs0108e-8ch":
    "Signalų tiltelis: saugo valdiklį, kai jutiklis siunčia aukštesnės įtampos signalą, nei valdiklis saugiai priima.",
  [BREADBOARD_HANDLE]: "Maketavimo plokštė: dalis sujungsite be litavimo.",
  [JUMPER_WIRES_HANDLE]: "Jungiamieji laidai dalims sujungti.",
  [USB_CABLE_HANDLE]: "USB kabelis programai įkelti ir maitinimui iš kompiuterio.",
  "rezistoriu-rinkinys-600":
    "Rezistorių rinkinys: temperatūros jutikliui ant laido reikia vieno rezistoriaus, kad signalas būtų patikimas.",
  "hc-05-bluetooth": "Bluetooth modulis ryšiui su telefonu.",
  "nrf24l01-plus": "Radijo modulis ryšiui tarp dviejų įrenginių.",
}

export const FALLBACK_REASON = "Reikalinga, kad rinkinys veiktų kartu."
