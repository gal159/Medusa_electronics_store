/**
 * „Kaip veikia patikra?“: trumpas paaiškinimas pirkėjui. Natūralus
 * <details> elementas atsidaro ir užsidaro klaviatūra (Enter, tarpas) be JS.
 * Taisyklių sąrašas atitinka backend'o variklio R1–R10 pavadinimus.
 */
const CHECKS = [
  "ar yra valdiklis",
  "maitinimo įtampa",
  "loginiai lygiai (pvz., 5 V signalas į 3,3 V įėjimą)",
  "srovės biudžetas kiekvienoje maitinimo linijoje",
  "I²C adresų konfliktai",
  "kontaktų ir sąsajų pakankamumas",
  "analoginiai įėjimai kartu su Wi-Fi",
  "priedai (maketavimo plokštė, laidai, kabelis)",
  "LED juostos valdymas ir papildomas maitinimas ilgoje juostoje",
]

export default function HowValidationWorks() {
  return (
    <details className="group relative w-fit small:self-end" data-testid="how-validation-works">
      <summary className="cursor-pointer list-none text-[17px] underline underline-offset-4 hover:text-[#09823b] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#09823b] [&::-webkit-details-marker]:hidden">
        Kaip veikia patikra?
      </summary>
      <div className="mt-3 flex w-[min(440px,calc(100vw-32px))] flex-col gap-3 rounded-[14px] border border-[#dedede] bg-white p-5 text-[15px] leading-snug text-[#3d3d3d] shadow-[0_12px_38px_#0002] small:absolute small:right-0 small:top-full small:z-30">
        <p>
          Po kiekvieno pakeitimo rinkinys siunčiamas į serverį ir tikrinamas pagal gamintojų techninius
          duomenis. Vertinama:
        </p>
        <ul className="list-disc pl-5">
          {CHECKS.map((check) => (
            <li key={check}>{check}</li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1.5">
          <div>
            <dt className="inline font-semibold text-[#92231f]">Klaida</dt>
            <dd className="inline"> – dalys neveiks kartu arba gali sugesti. Tokio rinkinio užsakyti negalima.</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-[#754700]">Įspėjimas</dt>
            <dd className="inline"> – veiks, bet be atsargos arba reikia papildomo veiksmo.</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-[#18477d]">Informacija</dt>
            <dd className="inline"> – patarimas, pvz., ko dar gali prireikti surinkimui.</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-[#121212]">Neįvertinta prekė</dt>
            <dd className="inline"> – prekė neturi techninės specifikacijos, todėl jos suderinamumas netikrinamas.</dd>
          </div>
        </dl>
        <p className="text-sm text-[#5c5c5c]">Žalia varnelė „Pridėta“ kortelėje reiškia tik pasirinkimą, ne suderinamumą.</p>
      </div>
    </details>
  )
}
