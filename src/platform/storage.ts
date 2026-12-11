import AsyncStorage from '@react-native-async-storage/async-storage';
import { Deck } from '../core/model';
export async function readDecks(): Promise<Deck[] | null> {
  const value = await AsyncStorage.getItem('cuelog:decks');
  return value ? JSON.parse(value) : null;
}
export async function writeDecks(decks: Deck[]) {
  await AsyncStorage.setItem('cuelog:decks', JSON.stringify(decks));
}
// iPad keeps PDFs as files in the app's document folder (see platform/pdf.tsx); these are web-only.
export async function savePdf(_file: Blob): Promise<string> {
  throw new Error('savePdf is only used on the web');
}
export async function loadPdf(_ref: string): Promise<Blob> {
  throw new Error('loadPdf is only used on the web');
}
