import * as Clipboard from 'expo-clipboard';

/** Copia al portapapeles del teléfono. Si falla devuelve failed; nunca abre la hoja de compartir. */
export async function copyText(text: string): Promise<'copied' | 'failed'> {
  const value = String(text || '').trim();
  if (!value) return 'failed';
  try {
    await Clipboard.setStringAsync(value);
    return 'copied';
  } catch {
    return 'failed';
  }
}
