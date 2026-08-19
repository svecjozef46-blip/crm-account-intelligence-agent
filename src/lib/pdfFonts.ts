import { Font } from "@react-pdf/renderer";
import { NOTO_SANS_REGULAR_BASE64, NOTO_SANS_BOLD_BASE64 } from "./fonts/notoSansBase64";

// Štandardný Helvetica font v PDF (Base14) nepozná slovenské znaky ako "ľ" alebo niektoré
// kombinácie s "č" - vykresľoval by ich ako poškodené/chýbajúce znaky. Preto appka pre PDF
// exporty (odpoveď agenta, denný digest) registruje Noto Sans, ktorý plnú slovenskú
// diakritiku podporuje. Font.register je idempotentný počas behu jedného procesu, ale
// v serverless prostredí sa modul môže znova načítať pri každom "cold starte" - preto
// registráciu obalíme jednoduchým guardom, aby sa nevolala zbytočne viackrát v tom istom module.
let registered = false;

export function ensurePdfFontsRegistered() {
  if (registered) return;
  Font.register({
    family: "NotoSans",
    fonts: [
      { src: `data:font/ttf;base64,${NOTO_SANS_REGULAR_BASE64}`, fontWeight: 400 },
      { src: `data:font/ttf;base64,${NOTO_SANS_BOLD_BASE64}`, fontWeight: 700 },
    ],
  });
  registered = true;
}
