import React from 'react';
import { Text, View } from 'react-native';
import Pdf from 'react-native-pdf';
import * as picker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { uid } from '../core/model';
import { s } from '../components/ui';
export async function pickPdf(): Promise<{ uri: string; name: string; count: number } | null> {
  const result = await picker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if ((asset.size || 0) > 20 * 1024 * 1024) throw new Error('PDF는 20MB 이하로 선택해주세요.');
  const target = new File(Paths.document, `${uid()}.pdf`);
  new File(asset.uri).copy(target);
  return { uri: target.uri, name: asset.name, count: 0 };
}
export function PdfView({ uri, page, onCount }: { uri: string; page: number; onCount?: (count: number) => void }) {
  const [error, setError] = React.useState(false);
  return (
    <View style={{ flex: 1, minHeight: 300 }}>
      {error ? (
        <Text style={s.muted}>PDF를 표시하지 못했어요. 파일을 다시 확인해주세요.</Text>
      ) : (
        <Pdf
          source={{ uri }}
          page={page}
          singlePage
          enablePaging
          onLoadComplete={(count) => onCount?.(count)}
          onError={() => setError(true)}
          style={{ flex: 1, minHeight: 300, backgroundColor: '#fff' }}
        />
      )}
    </View>
  );
}
export function PdfThumbnail({ uri, page }: { uri: string; page: number }) {
  return (
    <Pdf
      source={{ uri }}
      page={page}
      singlePage
      fitPolicy={0}
      style={{ width: '100%', height: 150, backgroundColor: '#fff' }}
    />
  );
}
