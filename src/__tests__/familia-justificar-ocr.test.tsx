import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import Justificar from "@/app/(familia)/familia/justificar";
import type { ContextoAcceso } from "@/lib/seguridad/contexto-acceso";
import * as envio from "@/plataforma/justificaciones/enviar-justificacion";
import { ProveedorSesion } from "@/plataforma/seguridad/contexto-sesion";

import { crearClienteFalso } from "./soporte/cliente-falso";

jest.mock("@react-native-community/netinfo", () => ({
  __esModule: true,
  default: { fetch: jest.fn(async () => ({ isConnected: true })), addEventListener: jest.fn(() => () => undefined) },
}));
jest.mock("expo-image", () => ({ Image: () => null }));
jest.mock("expo-image-picker", () => ({
  launchCameraAsync: jest.fn(async () => ({ canceled: false, assets: [{ uri: "file:///cache/foto.jpg", width: 4000, height: 3000 }] })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: null })),
}));
jest.mock("expo-image-manipulator", () => ({ ImageManipulator: { manipulate: jest.fn() }, SaveFormat: { JPEG: "jpeg" } }));
jest.mock("expo-file-system", () => ({ File: jest.fn() }));
jest.mock("expo-router", () => ({ ...jest.requireActual("expo-router"), useLocalSearchParams: () => ({ marcar: "nino-1|misa-8" }) }));
jest.mock("@/plataforma/justificaciones/leer-texto-ocr", () => ({
  leerTextoDeImagen: jest.fn(async () => ({ texto: "Clinica San Jose Fecha 08/11/2026 fiebre" })),
}));

const contexto: ContextoAcceso = {
  cuentaId: "cuenta-familia", credencialId: "credencial-1", rolesPropios: ["familia"], gruposAsignados: [],
  catequizandosApoderados: ["nino-1", "nino-2"], identidadOperativa: "Familia", esMenor: false,
};
const respuestas = {
  "GET /familia/ausencias-justificables": {
    cicloId: "c", diasPlazo: 7, ninos: [{ catequizandoId: "nino-1", nombres: "Ana" }, { catequizandoId: "nino-2", nombres: "Luis" }],
    ausencias: [
      { catequizandoId: "nino-1", sesionId: "misa-8", tipoSesion: "misa", fecha: "2026-11-08", venceEn: "2026-11-15T23:59:59-05:00" },
      { catequizandoId: "nino-2", sesionId: "misa-8", tipoSesion: "misa", fecha: "2026-11-08", venceEn: "2026-11-15T23:59:59-05:00" },
    ],
  },
};
let enviar: jest.SpyInstance;
beforeEach(() => {
  enviar = jest.spyOn(envio, "enviarJustificacion").mockImplementation(async ({ borrador, ausencias }) => ({
    borrador,
    lote: { loteId: borrador.loteId, evidenciaId: borrador.evidenciaId, justificaciones: ausencias.map((a, i) => ({ ...a, id: `j-${i}`, anticipada: false, estado: "pendiente" as const })) },
  }));
  jest.spyOn(router, "replace").mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

const montar = () =>
  render(
    <ProveedorSesion cargar={async () => ({ tipo: "familia", contexto })} cliente={crearClienteFalso(respuestas)}>
      <Justificar />
    </ProveedorSesion>
  );
const botonEnviar = () => screen.getByRole("button", { name: "Enviar" });

test("RF-411: leer datos de la foto sugiere causa y no envia automaticamente", async () => {
  montar();
  await screen.findByText("Ana · domingo 8 de noviembre");
  fireEvent.press(screen.getByText("Tomar foto"));
  await screen.findByText("Leer datos de la foto (opcional)");
  fireEvent.press(screen.getByText("Leer datos de la foto (opcional)"));
  expect(await screen.findByText("Sugerencia detectada")).toBeTruthy();
  expect(screen.getByText(/Causa sugerida: Salud del niño/)).toBeTruthy();
  expect(screen.getByText(/Fechas detectadas: 08\/11\/2026/)).toBeTruthy();
  expect(enviar).not.toHaveBeenCalled();
  expect(botonEnviar().props.accessibilityState?.disabled).toBeTruthy();
  fireEvent.press(screen.getByText("Usar esta causa"));
  await waitFor(() => expect(botonEnviar().props.accessibilityState?.disabled).toBeFalsy());
  expect(enviar).not.toHaveBeenCalled();
});

test("RF-411 RNF-406: si OCR falla el envio manual sigue disponible", async () => {
  const ocr = jest.requireMock("@/plataforma/justificaciones/leer-texto-ocr") as { leerTextoDeImagen: jest.Mock };
  ocr.leerTextoDeImagen.mockRejectedValueOnce(new Error("ocr fallo"));
  montar();
  await screen.findByText("Ana · domingo 8 de noviembre");
  fireEvent.press(screen.getByText("Tomar foto"));
  await screen.findByText("Leer datos de la foto (opcional)");
  fireEvent.press(screen.getByText("Leer datos de la foto (opcional)"));
  expect(await screen.findByText("No se pudo leer la foto. Puedes completar los datos manualmente.")).toBeTruthy();
  fireEvent.press(screen.getByText("Salud del niño"));
  await waitFor(() => expect(botonEnviar().props.accessibilityState?.disabled).toBeFalsy());
  fireEvent.press(botonEnviar());
  await waitFor(() => expect(enviar).toHaveBeenCalledTimes(1));
});


