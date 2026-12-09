import { detectarCausa, extraerFechas, sugerirDesdeTextoOcr } from "@/lib/justificaciones/ocr";

test("RF-411: detecta fechas en texto OCR", () => {
  expect(extraerFechas("Certificado medico 08/11/2026 y 09-11-2026")).toEqual(["08/11/2026", "09-11-2026"]);
});

test("RF-411: sugiere causa de salud cuando el texto parece medico", () => {
  expect(sugerirDesdeTextoOcr("Clinica San Jose\nPaciente con fiebre\nFecha 08/11/2026").causa).toBe("salud_nino");
});

test("RF-411: sugiere causa escolar cuando el texto menciona colegio", () => {
  expect(sugerirDesdeTextoOcr("Colegio Nacional - concurso escolar 10/11/2026").causa).toBe("evento_escolar");
});

test("RF-411: no sugiere causa cuando no hay pistas claras", () => {
  expect(detectarCausa("texto sin relacion")).toBeUndefined();
  expect(sugerirDesdeTextoOcr("   ").fechas).toEqual([]);
});
