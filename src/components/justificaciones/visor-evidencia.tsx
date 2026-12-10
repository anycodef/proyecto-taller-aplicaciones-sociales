import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Aviso, Boton } from '@/components/ui';
import { ETIQUETAS_CAUSA } from '@/lib/justificaciones/causas';
import type { Evidencia } from '@/lib/justificaciones/cliente-justificaciones';
import { sugerirDesdeTextoOcr, type SugerenciaOcr } from '@/lib/justificaciones/ocr';
import { AVISO_SIN_CONEXION } from '@/lib/justificaciones/presentacion';
import { leerTextoDeImagen } from '@/plataforma/justificaciones/leer-texto-ocr';
import { useConexion } from '@/plataforma/justificaciones/usar-conexion';
import { colores, espacio, radio, tipografia } from '@/tema';

export interface PropiedadesVisorEvidencia {
  justificacionId: string;
  /** Pide una SAS nueva cada vez que se abre: la URL caduca en 5 minutos. */
  obtener: (justificacionId: string) => Promise<Evidencia>;
}

/** Lectura OCR opcional de una foto (RF-411): solo a pedido, solo en esta pantalla y sin guardar el texto (RNF-406). */
function LecturaFoto({ url }: { url: string }) {
  const [leyendo, setLeyendo] = useState(false);
  const [sugerencia, setSugerencia] = useState<SugerenciaOcr | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const montado = useRef(true);
  useEffect(() => () => { montado.current = false; }, []);

  const leer = async () => {
    setLeyendo(true);
    setAviso(null);
    try {
      const { texto } = await leerTextoDeImagen(url);
      if (montado.current) setSugerencia(sugerirDesdeTextoOcr(texto));
    } catch {
      if (montado.current) { setSugerencia(null); setAviso('No se pudo leer la foto. Revísala a simple vista.'); }
    } finally {
      if (montado.current) setLeyendo(false);
    }
  };

  return (
    <View style={estilos.lectura}>
      <Boton etiqueta={leyendo ? 'Leyendo foto...' : 'Leer datos de la foto (opcional)'} variante="enlace" alPresionar={() => void leer()} cargando={leyendo} deshabilitado={leyendo} />
      {aviso ? <Aviso tono="advertencia" mensaje={aviso} /> : null}
      {sugerencia ? (
        <View style={estilos.resultado}>
          <Text style={tipografia.etiqueta}>Sugerencia detectada</Text>
          {sugerencia.causa ? <Text style={tipografia.nota}>{`Causa sugerida: ${ETIQUETAS_CAUSA[sugerencia.causa]}`}</Text> : null}
          {sugerencia.fechas.length ? <Text style={tipografia.nota}>{`Fechas detectadas: ${sugerencia.fechas.join(', ')}`}</Text> : null}
          {sugerencia.texto ? <Text style={[tipografia.nota, estilos.suave]}>{`Texto leído: ${sugerencia.texto.slice(0, 180)}`}</Text> : <Text style={tipografia.nota}>No se detectó texto útil.</Text>}
          <Text style={[tipografia.nota, estilos.suave]}>Es solo una ayuda: la decisión sigue siendo de la coordinación.</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Sin caché en disco ni memoria: la evidencia nunca queda en el celular (RNF-101, D-410). */
export function VisorEvidencia({ justificacionId, obtener }: PropiedadesVisorEvidencia) {
  const conectado = useConexion();
  // Se guarda con su id: al cambiar de justificación no se muestra la evidencia anterior.
  const [abierta, setAbierta] = useState<{ id: string; evidencia: Evidencia } | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);

  useEffect(() => {
    if (conectado !== true) return;
    let vigente = true;
    obtener(justificacionId)
      .then((resultado) => { if (vigente) setAbierta({ id: justificacionId, evidencia: resultado }); })
      .catch((error: unknown) => {
        if (!vigente) return;
        const codigo = error && typeof error === 'object' && 'codigo' in error ? String((error as { codigo: unknown }).codigo) : '';
        setFallo(codigo === 'sin_evidencia' ? 'La evidencia ya no está disponible: se eliminó por retiro del consentimiento o retención.' : 'No pudimos abrir la evidencia.');
      });
    return () => { vigente = false; };
  }, [conectado, justificacionId, obtener]);

  if (conectado === false) return <Aviso tono="advertencia" mensaje={AVISO_SIN_CONEXION} />;
  if (fallo) return <Aviso tono="error" mensaje={fallo} />;
  const evidencia = abierta?.id === justificacionId ? abierta.evidencia : null;
  if (!evidencia) return <Text style={[tipografia.nota, estilos.suave]}>Abriendo la evidencia…</Text>;
  return (
    <View style={estilos.fotos}>
      {evidencia.archivos.map((archivo) => (
        <View key={archivo.orden} style={estilos.lectura}>
          <Image
            source={{ uri: archivo.url }}
            cachePolicy="none"
            contentFit="contain"
            style={estilos.foto}
            accessibilityLabel={`Evidencia, foto ${archivo.orden}`}
          />
          <LecturaFoto url={archivo.url} />
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  fotos: { gap: espacio.m },
  foto: { width: '100%', aspectRatio: 3 / 4, borderRadius: radio.tarjeta, backgroundColor: colores.neutroFondo },
  suave: { color: colores.textoSuave },
  lectura: { gap: espacio.s },
  resultado: { gap: espacio.xs, padding: espacio.m, borderRadius: radio.tarjeta, backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde },
});
