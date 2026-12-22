import { Product, SearchPage } from "@/types/product";

const TIMEOUT_MS = 8000;

// Fetches JSON from the backend. Errors carry a message that can be shown as is.
async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
  signal?.addEventListener("abort", () => controller.abort());

  try {
    const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}${path}`, {
      signal: controller.signal,
    });
    const body = await response.json();
    if (!response.ok) {
      throw new Error(
        typeof body.detail === "string" ? body.detail : "Something went wrong",
      );
    }
    return body;
  } catch (err: unknown) {
    if (signal?.aborted) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        "Request timed out. Check your connection and try again.",
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function fetchProduct(barcode: string): Promise<Product> {
  return getJson(`/products/${encodeURIComponent(barcode)}`);
}

export function fetchProducts(barcodes: string[]): Promise<Product[]> {
  if (barcodes.length === 0) return Promise.resolve([]);
  const query = barcodes
    .map((barcode) => `barcodes=${encodeURIComponent(barcode)}`)
    .join("&");
  return getJson(`/products/?${query}`);
}

export function searchProducts(
  query: string,
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<SearchPage> {
  return getJson(
    `/search?q=${encodeURIComponent(query)}&offset=${offset}&limit=${limit}`,
    signal,
  );
}

export function isAbort(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError";
}
