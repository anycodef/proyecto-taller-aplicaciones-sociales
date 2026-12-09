import { recognize } from "tesseract.js";

export type ResultadoOcr = { texto: string };

export async function leerTextoDeImagen(uri: string): Promise<ResultadoOcr> {
  const resultado = await recognize(uri, "spa", { logger: () => undefined });
  return { texto: (resultado.data as { text?: string } | undefined)?.text ?? "" };
}
