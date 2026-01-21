import { OutfitItem } from '../types/post';
import { db } from './database';

export async function saveItemToLibrary(item: OutfitItem): Promise<void> {
  await db.addItem(item);
}

export async function getItemLibrary(): Promise<OutfitItem[]> {
  return await db.getItems();
}

export async function removeItemFromLibrary(itemId: string): Promise<void> {
  await db.removeItem(itemId);
}

