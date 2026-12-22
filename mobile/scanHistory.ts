import AsyncStorage from "@react-native-async-storage/async-storage";

export interface HistoryEntry {
  barcode: string;
  viewedAt: number;
}

const STORAGE_KEY = "scanHistory";
const MAX_ENTRIES = 200;

export async function getHistory(): Promise<HistoryEntry[]> {
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : [];
}

async function saveHistory(entries: HistoryEntry[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export async function addToHistory(barcode: string) {
  const entries = await getHistory();
  const rest = entries.filter((entry) => entry.barcode !== barcode);
  await saveHistory(
    [{ barcode, viewedAt: Date.now() }, ...rest].slice(0, MAX_ENTRIES),
  );
}

export async function removeFromHistory(barcode: string) {
  const entries = await getHistory();
  await saveHistory(entries.filter((entry) => entry.barcode !== barcode));
}
