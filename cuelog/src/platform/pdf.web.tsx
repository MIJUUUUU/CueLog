import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import * as picker from 'expo-document-picker';
import { s } from '../components/ui';
const load = async () => { const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'; return pdfjs; };
export async function pickPdf(): Promise<{ uri: string; name: string; count: number } | null> {
  const result = await picker.getDocumentAsync({ type: 'application/pdf', multiple: false }); if (result.canceled) return null;
  const asset = result.assets[0]; if ((asset.size || 0) > 20 * 1024 * 1024) throw new Error('PDF는 20MB 이하로 선택해주세요.');
  const file = asset.file || await (await fetch(asset.uri)).blob();
  const uri = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result as string); reader.onerror = reject; reader.readAsDataURL(file); });
  const pdfjs = await load(); const doc = await pdfjs.getDocument(uri).promise; const count = doc.numPages; await doc.destroy();
  if (count > 100) throw new Error('PDF는 100쪽 이하로 선택해주세요.'); return { uri, name: asset.name, count };
}
export function PdfView({ uri, page, onCount }: { uri: string; page: number; onCount?: (count: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(true);
  useEffect(() => { let alive = true; let task: any; let render: any; setBusy(true); setError('');
    (async () => { try { const pdfjs = await load(); if (!alive) return; task = pdfjs.getDocument(uri); const doc = await task.promise; if (!alive) return; onCount?.(doc.numPages); const pdfPage = await doc.getPage(page); if (!alive || !canvas.current) return; const viewport = pdfPage.getViewport({ scale: 1.7 }); const el = canvas.current; el.width = viewport.width; el.height = viewport.height; render = pdfPage.render({ canvas: el, canvasContext: el.getContext('2d')!, viewport }); await render.promise; if (alive) setBusy(false); } catch { if (alive) { setError('PDF를 표시하지 못했어요. 파일을 다시 확인해주세요.'); setBusy(false); } } })();
    return () => { alive = false; render?.cancel(); task?.destroy(); };
  }, [uri, page]);
  return <View style={{ flex: 1, minHeight: 260, alignItems: 'center', justifyContent: 'center', padding: 12 }}>{busy && <ActivityIndicator />}{error ? <Text style={s.muted}>{error}</Text> : <canvas ref={canvas} aria-label={`발표 자료 ${page}쪽`} style={{ display: busy ? 'none' : 'block', maxWidth: '100%', maxHeight: 540, objectFit: 'contain', width: '100%', height: 'auto' }} />}</View>;
}
