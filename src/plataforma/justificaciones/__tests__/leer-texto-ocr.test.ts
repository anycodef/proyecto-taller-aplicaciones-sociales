import { sugerirDesdeTextoOcr } from "@/lib/justificaciones/ocr";
import { leerTextoDeImagen } from "@/plataforma/justificaciones/leer-texto-ocr";
import { recognize } from "tesseract.js";

jest.mock("tesseract.js", () => ({
  recognize: jest.fn(async () => ({ data: { text: "Clinica San Jose\nFecha 08/11/2026" } })),
}), { virtual: true });

test("RF-411 RNF-406: lee texto OCR localmente y devuelve sugerencia editable", async () => {
  const resultado = await leerTextoDeImagen("file:///foto.jpg");
  const sugerencia = sugerirDesdeTextoOcr(resultado.texto);

  expect(recognize).toHaveBeenCalledWith("file:///foto.jpg", "spa", expect.any(Object));
  expect(sugerencia.causa).toBe("salud_nino");
  expect(sugerencia.fechas).toContain("08/11/2026");
});
