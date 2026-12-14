import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import * as picker from 'expo-document-picker';
import { s } from '../components/ui';
import { pdfIdOf, serverPdfIdOf, sharePdfIdOf } from '../core/pdfRefs';
import { backend } from '../backend';
type PdfJs = { getDocument: (...args: any[]) => any };
let pdfjsPromise: Promise<PdfJs> | null = null;
function load(): Promise<PdfJs> {
  const browser = window as Window & { __cuelogPdfjs?: PdfJs };
  if (browser.__cuelogPdfjs) return Promise.resolve(browser.__cuelogPdfjs);
  if (!pdfjsPromise)
    pdfjsPromise = new Promise<PdfJs>((resolve, reject) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = '/pdf-bridge.mjs';
      script.onload = () =>
        browser.__cuelogPdfjs ? resolve(browser.__cuelogPdfjs) : reject(new Error('PDF 모듈을 불러오지 못했어요.'));
      script.onerror = () => reject(new Error('PDF 모듈을 불러오지 못했어요.'));
      document.head.appendChild(script);
    }).catch((error) => {
      pdfjsPromise = null;
      throw error;
    });
  return pdfjsPromise;
}
/**
 * One open pdf.js document shared by the page view and the thumbnails.
 * Turning pages reuses it; opening a different PDF closes the previous one.
 */
let openDoc: { uri: string; promise: Promise<any> } | null = null;
function openDocument(uri: string): Promise<any> {
  if (openDoc?.uri === uri) return openDoc.promise;
  const previous = openDoc;
  const promise = (async () => {
    const pdfjs = await load();
    // Stored PDFs are read from IndexedDB; older decks may still hold a data URL.
    const shared = sharePdfIdOf(uri);
    const source = shared
      ? { data: new Uint8Array(await (await backend.share!.loadPdf(shared)).arrayBuffer()) }
      : pdfIdOf(uri) || serverPdfIdOf(uri)
        ? { data: new Uint8Array(await (await backend.files.loadPdf(uri)).arrayBuffer()) }
        : uri;
    return pdfjs.getDocument(source).promise;
  })();
  openDoc = { uri, promise };
  promise.catch(() => {
    if (openDoc?.promise === promise) openDoc = null;
  });
  previous?.promise.then((doc) => doc.destroy()).catch(() => {});
  return promise;
}
export async function pickPdf(): Promise<{ uri: string; name: string; count: number } | null> {
  const result = await picker.getDocumentAsync({ type: 'application/pdf', multiple: false });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if ((asset.size || 0) > 20 * 1024 * 1024) throw new Error('PDF는 20MB 이하로 선택해주세요.');
  const file = asset.file || (await (await fetch(asset.uri)).blob());
  const pdfjs = await load();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const count = doc.numPages;
  await doc.destroy();
  if (count > 100) throw new Error('PDF는 100쪽 이하로 선택해주세요.');
  const uri = await backend.files.savePdf(file);
  return { uri, name: asset.name, count };
}
export function PdfView({ uri, page, onCount }: { uri: string; page: number; onCount?: (count: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [ratio, setRatio] = useState(0); // page width / height
  useEffect(() => {
    let alive = true;
    let render: any;
    setBusy(true);
    setError('');
    (async () => {
      try {
        const doc = await openDocument(uri);
        if (!alive) return;
        onCount?.(doc.numPages);
        const pdfPage = await doc.getPage(page);
        if (!alive || !canvas.current) return;
        const viewport = pdfPage.getViewport({ scale: 1.7 });
        const el = canvas.current;
        el.width = viewport.width;
        el.height = viewport.height;
        setRatio(viewport.width / viewport.height);
        render = pdfPage.render({ canvas: el, canvasContext: el.getContext('2d')!, viewport });
        await render.promise;
        if (alive) setBusy(false);
      } catch {
        if (alive) {
          setError('PDF를 표시하지 못했어요. 파일을 다시 확인해주세요.');
          setBusy(false);
        }
      }
    })();
    return () => {
      alive = false;
      render?.cancel();
    };
  }, [uri, page]);
  // Largest size that keeps the page ratio and fits inside the pane (no cropping, no page scroll).
  const fitted =
    ratio && box.width && box.height
      ? box.width / box.height > ratio
        ? { width: box.height * ratio, height: box.height }
        : { width: box.width, height: box.width / ratio }
      : null;
  return (
    <View
      style={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', padding: 12 }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setBox({ width: Math.max(0, width - 24), height: Math.max(0, height - 24) });
      }}
    >
      {busy && <ActivityIndicator />}
      {error ? (
        <Text style={s.muted}>{error}</Text>
      ) : (
        <canvas
          ref={canvas}
          aria-label={`발표 자료 ${page}쪽`}
          style={{
            display: busy ? 'none' : 'block',
            ...(fitted ? { width: fitted.width, height: fitted.height } : { width: '100%', height: 'auto' }),
          }}
        />
      )}
    </View>
  );
}
export function PdfThumbnail({ uri, page }: { uri: string; page: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    let render: any;
    setError(false);
    (async () => {
      try {
        const document = await openDocument(uri);
        if (!alive) return;
        const pdfPage = await document.getPage(page);
        if (!alive || !canvas.current) return;
        const base = pdfPage.getViewport({ scale: 1 });
        const ratio = Math.min(280 / base.width, 150 / base.height);
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale: ratio * pixelRatio });
        const element = canvas.current;
        element.width = Math.ceil(viewport.width);
        element.height = Math.ceil(viewport.height);
        element.style.width = `${viewport.width / pixelRatio}px`;
        element.style.height = `${viewport.height / pixelRatio}px`;
        render = pdfPage.render({ canvas: element, canvasContext: element.getContext('2d')!, viewport });
        await render.promise;
      } catch (cause) {
        if (alive && (cause as Error)?.name !== 'RenderingCancelledException') setError(true);
      }
    })();
    return () => {
      alive = false;
      render?.cancel();
    };
  }, [uri, page]);
  if (error) return <Text style={s.muted}>미리보기를 표시하지 못했어요</Text>;
  return (
    <canvas
      ref={canvas}
      aria-label={`PDF ${page}쪽 미리보기`}
      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
    />
  );
}
