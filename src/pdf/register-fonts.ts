import path from "node:path";
import { Font } from "@react-pdf/renderer";

let registered = false;

export function registerJapaneseFonts(): void {
  if (registered) return;
  const src = path.join(
    process.cwd(),
    "public/fonts/NotoSansJP-Regular.otf",
  );
  Font.register({
    family: "NotoSansJP",
    src,
  });
  registered = true;
}

export const PDF_FONT_FAMILY = "NotoSansJP";
