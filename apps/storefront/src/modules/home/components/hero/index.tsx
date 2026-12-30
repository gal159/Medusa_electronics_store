import Image from "next/image"

import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckCircleIcon,
  CheckIcon,
  SlidersIcon,
} from "@modules/common/icons/store-icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

import styles from "../home.module.css"

/**
 * Pavyzdinio rinkinio (ESP32 + BME280 + SSD1306 + laidai) patikros žymės.
 * Tai iliustracija, ne pirkėjo krepšelio būsena. Rinkinys patikrintas per
 * POST /store/kits/validate (2026-12-30): 0 klaidų, 0 įspėjimų. Rodomos tik
 * taisyklės, kurios šiam rinkiniui iš tiesų įvertintos: R2 (įtampa), R3
 * (loginiai lygiai, visi 3,3 V) ir R5 (I²C adresai 0x76 ir 0x3C). „Srovė“
 * nerodoma, nes R4 SSD1306 srovės neįvertina (specifikacijoje jos nėra).
 */
const EXAMPLE_CHECKS = ["Įtampa", "Loginiai lygiai", "I²C adresai"]

const Hero = () => {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`${styles.wrap} ${styles.heroInner}`}>
        <div className={styles.copy}>
          <h1 id="hero-title" className={styles.title}>
            Sukurkite savo
            <br />
            elektronikos rinkinį<span className={styles.dot}>.</span>
          </h1>
          <p className={styles.lead}>
            Pasirinkite komponentus arba leiskite vedliui juos parinkti. Suderinamumą patikrinsime prieš
            užsakant.
          </p>
          <div className={styles.ctas}>
            <LocalizedClientLink
              href="/configurator/vedlys"
              className={`${styles.btn} ${styles.btnPrimary}`}
              data-testid="hero-wizard-link"
            >
              Pradėti su vedliu <ArrowRightIcon className={styles.icon} />
            </LocalizedClientLink>
            <LocalizedClientLink href="/configurator" className={styles.btn} data-testid="hero-configurator-link">
              <SlidersIcon className={styles.icon} /> Konfigūruoti rinkinį
            </LocalizedClientLink>
          </div>
          <LocalizedClientLink href="/store" className={styles.more} data-testid="hero-store-link">
            Visi komponentai <ArrowUpRightIcon className={styles.icon} />
          </LocalizedClientLink>
        </div>

        <div className={styles.art}>
          <Image
            className={`${styles.part} ${styles.wires}`}
            src="/home/dupont-laidai.webp"
            alt=""
            width={627}
            height={320}
          />
          <Image
            className={`${styles.part} ${styles.sensor}`}
            src="/home/bme280.webp"
            alt="BME280 jutiklis"
            width={464}
            height={478}
          />
          <Image
            className={`${styles.part} ${styles.board}`}
            src="/home/esp32-devkit.webp"
            alt="ESP32 plokštė"
            width={552}
            height={593}
            fetchPriority="high"
            loading="eager"
          />
          <Image
            className={`${styles.part} ${styles.display}`}
            src="/home/oled-ekranas.webp"
            alt="OLED ekranas"
            width={532}
            height={504}
          />
          <span className={`${styles.callout} ${styles.calloutBme}`} aria-hidden>
            BME280
          </span>
          <span className={`${styles.callout} ${styles.calloutEsp}`} aria-hidden>
            ESP32
          </span>
          <span className={`${styles.callout} ${styles.calloutOled}`} aria-hidden>
            OLED ekranas
          </span>
          <div className={styles.status} role="group" aria-label="Pavyzdinio rinkinio patikra">
            <p className={styles.statusTitle}>
              <CheckCircleIcon className={styles.icon} /> Rinkinys suderinamas
            </p>
            <ul className={styles.statusChecks}>
              {EXAMPLE_CHECKS.map((check) => (
                <li key={check} className={styles.statusCheck}>
                  <CheckIcon className={styles.icon} />
                  {check}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
