import AsyncStorage from '@react-native-async-storage/async-storage';
import { Deck } from '../core/model';
export async function readDecks(): Promise<Deck[] | null> {
  const value = await AsyncStorage.getItem('cuelog:decks');
  return value ? JSON.parse(value) : null;
}
export async function writeDecks(decks: Deck[]) {
  await AsyncStorage.setItem('cuelog:decks', JSON.stringify(decks));
}
