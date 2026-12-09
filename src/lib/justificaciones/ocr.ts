import { CAUSAS } from "./causas";
import type { Causa } from "./tipos";

export type SugerenciaOcr = {
  causa?: Causa;
  fechas: string[];
  texto: string;
};

const NORMALIZAR = /[^\p{L}\p{N}\s/.-]+/gu;

const PISTAS_CAUSA: Record<Causa, string[]> = {
  salud_nino: ["medic", "hospital", "clinica", "doctor", "doctora", "receta", "enfermedad", "fiebre", "dolor", "descanso", "diagnost", "tratamiento", "consulta", "salud", "urgencia", "pediatr"],
  familiar_directo: ["fallec", "defunc", "duelo", "funeral", "velorio", "condol", "familiar", "padre", "madre", "abuelo", "abuela", "hermano", "hermana"],
  evento_escolar: ["colegio", "escuela", "escolar", "institucion educativa", "direccion academ", "concurso", "olimpiada", "viaje de estudios", "ceremonia", "desfile", "simulacro"],
};

const MAXIMO_TEXTO = 500;

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(NORMALIZAR, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extraerFechas(texto: string): string[] {
  const halladas = new Set<string>();
  for (const m of texto.matchAll(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})\b/g)) {
    if (m[0]) halladas.add(m[0]);
  }
  for (const m of texto.matchAll(/\b(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})\b/g)) {
    if (m[0]) halladas.add(m[0]);
  }
  return [...halladas].slice(0, 5);
}

export function detectarCausa(textoNormalizado: string): Causa | undefined {
  let mejor: { causa: Causa; puntaje: number } | undefined;
  for (const causa of CAUSAS) {
    const puntaje = PISTAS_CAUSA[causa].reduce((acc, pista) => (textoNormalizado.includes(pista) ? acc + 1 : acc), 0);
    if (puntaje > 0 && (!mejor || puntaje > mejor.puntaje)) mejor = { causa, puntaje };
  }
  if (!mejor) return undefined;
  const empatados = CAUSAS.filter((causa) => PISTAS_CAUSA[causa].reduce((acc, pista) => (textoNormalizado.includes(pista) ? acc + 1 : acc), 0) === mejor!.puntaje);
  return empatados.length === 1 ? mejor.causa : undefined;
}

export function sugerirDesdeTextoOcr(texto: string): SugerenciaOcr {
  const limpio = texto.replace(/\s+/g, " ").trim().slice(0, MAXIMO_TEXTO);
  const normalizado = normalizar(limpio);
  return {
    causa: detectarCausa(normalizado),
    fechas: extraerFechas(limpio),
    texto: limpio,
  };
}
