# Prekių nuotraukos seed skriptui

Failo vardas = prekės handle, pvz. `esp32-devkit-v1.jpg`, `hc-sr04.png`.
Papildomos galerijos nuotraukos: `<handle>-2.jpg`, `<handle>-3.jpg` (rodomos ta tvarka).
Tinka .jpg, .png, .webp; geriausia kvadratinės ~800x800 px.

`seed-components.ts` įkelia šias nuotraukas per Medusa failų modulį ir priskiria
jas tik toms prekėms, kurios dar neturi pagrindinės nuotraukos. Jei nuotrauka
pakeista admin'e, seed jos neperrašo. Kitokio vardo failai ignoruojami.

Šaltiniai ir licencijos (pildyti kiekvienai nuotraukai Aprašui):

| Failas | Šaltinis (URL) | Licencija / leidimas |
|---|---|---|
