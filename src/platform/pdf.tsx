import React from 'react';
import { Text, View } from 'react-native';
import Pdf from 'react-native-pdf';
import * as picker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { uid } from '../core/model';
import { serverPdfIdOf } from '../core/pdfRefs';
import { backend } from '../backend';
import { s } from '../components/ui';
export async function pickPdf(): Promise<{ uri: string; name: string; count: number } | null> {
  const result = await picker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if ((asset.size || 0) > 20 * 1024 * 1024) throw new Error('PDF는 20MB 이하로 선택해주세요.');
  if (backend.name === 'appwrite') {
    const ref = await backend.files.savePdf(new File(asset.uri));
    return { uri: ref, name: asset.name, count: 0 };
  }
  const target = new File(Paths.document, `${uid()}.pdf`);
  new File(asset.uri).copy(target);
  return { uri: target.uri, name: asset.name, count: 0 };
}
const pdfCache = new Map<string, Promise<string>>();
function localPdfUri(ref: string): Promise<string> {
  if (!serverPdfIdOf(ref)) return Promise.resolve(ref);
  if (!pdfCache.has(ref)) {
    const task = (async () => {
      const bytes = new Uint8Array(await (await backend.files.loadPdf(ref)).arrayBuffer());
      const target = new File(Paths.cache, `${serverPdfIdOf(ref)}.pdf`);
      target.write(bytes);
      return target.uri;
    })().catch((error) => {
      pdfCache.delete(ref);
      throw error;
    });
    pdfCache.set(ref, task);
  }
  return pdfCache.get(ref)!;
}
export function PdfView({ uri, page, onCount }: { uri: string; page: number; onCount?: (count: number) => void }) {
  const [error, setError] = React.useState(false);
  const [source, setSource] = React.useState<string | null>(null);
  React.useEffect(() => {
    let alive = true;
    setSource(null);
    setError(false);
    localPdfUri(uri)
      .then((value) => alive && setSource(value))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [uri]);
  return (
    <View style={{ flex: 1, minHeight: 300 }}>
      {error ? (
        <Text style={s.muted}>PDF를 표시하지 못했어요. 파일을 다시 확인해주세요.</Text>
      ) : source ? (
        <Pdf
          source={{ uri: source }}
          page={page}
          singlePage
          enablePaging
          onLoadComplete={(count) => onCount?.(count)}
          onError={() => setError(true)}
          style={{ flex: 1, minHeight: 300, backgroundColor: '#fff' }}
        />
      ) : null}
    </View>
  );
}
export function PdfThumbnail({ uri, page }: { uri: string; page: number }) {
  const [source, setSource] = React.useState<string | null>(null);
  React.useEffect(() => {
    let alive = true;
    localPdfUri(uri)
      .then((value) => alive && setSource(value))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [uri]);
  if (!source) return null;
  return (
    <Pdf
      source={{ uri: source }}
      page={page}
      singlePage
      fitPolicy={0}
      style={{ width: '100%', height: 150, backgroundColor: '#fff' }}
    />
  );
}
