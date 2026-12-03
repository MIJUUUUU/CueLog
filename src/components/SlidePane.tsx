import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Deck, Page } from '../core/model';
import { PdfView } from '../platform/pdf';
import { theme } from '../theme';
import { Button, Icon, s } from './ui';

const c = theme.colors;

type Props = {
  deck: Deck;
  page: Page;
  wide: boolean;
  /** Fitted to the window: take whatever height is left instead of a fixed minimum. */
  fit?: boolean;
  /** Show the "add a PDF" prompt when there is no PDF yet (editor only). */
  canUpload?: boolean;
  importing?: boolean;
  onRequestPdf?: () => void;
  onCount?: (count: number) => void;
};

/** Left half of the work sheet: the PDF page, an upload prompt, or a placeholder for script-only pages. */
export default function SlidePane({ deck, page, wide, fit, canUpload, importing, onRequestPdf, onCount }: Props) {
  return (
    <View style={{ flex: 1, minHeight: fit ? 0 : wide ? 420 : 300, justifyContent: 'center' }}>
      {deck.pdf && page.pdfPage ? (
        <PdfView uri={deck.pdf} page={page.pdfPage} onCount={onCount} />
      ) : canUpload && !deck.pdf ? (
        <View style={[styles.uploadArea, fit && styles.uploadAreaFit]}>
          <Icon name="upload" size={32} color={c.primary} />
          <Text style={s.h2}>발표 PDF를 넣어주세요</Text>
          <Text style={[s.muted, { textAlign: 'center' }]}>
            왼쪽에는 자료, 오른쪽에는 대본.{'\n'}페이지를 넘기며 한 장씩 준비해요.
          </Text>
          <Button variant="primary" loading={importing} onPress={() => onRequestPdf?.()}>
            PDF 불러오기
          </Button>
          <Text style={s.muted}>최대 20MB · 100쪽</Text>
        </View>
      ) : (
        <View style={{ padding: 32, gap: 24 }}>
          <Text style={[s.label, { color: c.primary }]}>발표 자료</Text>
          <Text style={s.h1}>{page.title}</Text>
          <Text style={s.muted}>PDF 없이 작성한 대본 페이지예요.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  uploadArea: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 28, minHeight: 380 },
  uploadAreaFit: { minHeight: 0, gap: 14, padding: 20 },
});
