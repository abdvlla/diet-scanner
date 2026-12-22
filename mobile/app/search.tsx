import { fetchProduct, isAbort, searchProducts } from "@/api";
import ProductInfo from "@/components/ProductInfo";
import ProductRow, { rowStyles } from "@/components/ProductRow";
import { getRestrictions } from "@/restrictions";
import { addToHistory } from "@/scanHistory";
import { Product, SearchResult } from "@/types/product";
import Ionicons from "@expo/vector-icons/Ionicons";
import BottomSheet from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Skeleton } from "moti/skeleton";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TextInputInstance,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 400;
const FIRST_PAGE_SIZE = 20;
const MORE_PAGE_SIZE = 10;

function resultKey(result: SearchResult): string {
  return `${result.name.toLowerCase()}|${result.brand.toLowerCase()}`;
}

interface FinishedSearch {
  query: string;
  results: SearchResult[];
  error: string | null;
  nextOffset: number;
  hasMore: boolean;
  loadMoreError: string | null;
}

const skeletonColors = ["#E5E3DC", "#EDEBE4", "#E5E3DC"];

function ResultsSkeleton() {
  return (
    <View style={styles.list}>
      {Array.from({ length: 6 }).map((_, i) => (
        <View key={i} style={styles.skeletonRow}>
          <Skeleton
            colorMode="light"
            colors={skeletonColors}
            width={44}
            height={44}
            radius={10}
          />
          <Skeleton
            colorMode="light"
            colors={skeletonColors}
            width={44}
            height={44}
            radius={10}
          />
          <Skeleton
            colorMode="light"
            colors={skeletonColors}
            width={160}
            height={18}
            radius={4}
          />
        </View>
      ))}
    </View>
  );
}

export default function Search() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [finished, setFinished] = useState<FinishedSearch | null>(null);
  const [loadingMoreFor, setLoadingMoreFor] = useState<string | null>(null);
  const inputRef = useRef<TextInputInstance>(null);

  const [product, setProduct] = useState<Product | null>(null);
  const [isProductLoading, setProductLoading] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);
  const [restrictions, setRestrictions] = useState<string[]>([]);
  const bottomSheetRef = useRef<BottomSheet>(null);
  const latestBarcode = useRef<string | null>(null);

  useEffect(() => {
    getRestrictions().then(setRestrictions);
  }, []);

  const trimmed = query.trim();

  const current = finished?.query === trimmed ? finished : null;
  const isSearching = trimmed.length >= MIN_QUERY_LENGTH && !current;
  const isLoadingMore = current !== null && loadingMoreFor === trimmed;

  useEffect(() => {
    if (trimmed.length < MIN_QUERY_LENGTH) return;

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      try {
        const page = await searchProducts(
          trimmed,
          0,
          FIRST_PAGE_SIZE,
          controller.signal,
        );
        setFinished({
          query: trimmed,
          results: page.results,
          error: null,
          nextOffset: FIRST_PAGE_SIZE,
          hasMore: page.has_more,
          loadMoreError: null,
        });
      } catch (err: unknown) {
        if (isAbort(err) && controller.signal.aborted) return;
        const error = err instanceof Error ? err.message : "Search failed";
        setFinished({
          query: trimmed,
          results: [],
          error,
          nextOffset: 0,
          hasMore: false,
          loadMoreError: null,
        });
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [trimmed]);

  async function loadMore() {
    if (!current || isLoadingMore) return;
    const { query: searched, nextOffset } = current;
    setLoadingMoreFor(searched);

    const update = (change: (prev: FinishedSearch) => FinishedSearch) =>
      setFinished((prev) => (prev?.query === searched ? change(prev) : prev));

    try {
      const page = await searchProducts(searched, nextOffset, MORE_PAGE_SIZE);
      update((prev) => {
        const seen = new Set(prev.results.map(resultKey));
        return {
          ...prev,
          results: [
            ...prev.results,
            ...page.results.filter((r) => !seen.has(resultKey(r))),
          ],
          nextOffset: nextOffset + MORE_PAGE_SIZE,
          hasMore: page.has_more,
          loadMoreError: null,
        };
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Couldn't load more results";
      update((prev) => ({ ...prev, loadMoreError: message }));
    } finally {
      setLoadingMoreFor((loading) => (loading === searched ? null : loading));
    }
  }

  function clearQuery() {
    setQuery("");
    inputRef.current?.focus();
  }

  function renderFooter() {
    if (!current?.hasMore) return null;
    if (isLoadingMore) {
      return <ActivityIndicator style={styles.footer} color="#6B6B6B" />;
    }
    return (
      <View style={styles.footer}>
        {current.loadMoreError && (
          <Text style={styles.footerError}>{current.loadMoreError}</Text>
        )}
        <TouchableOpacity
          style={styles.loadMoreButton}
          activeOpacity={0.7}
          onPress={loadMore}
        >
          <Text style={styles.loadMoreText}>
            {current.loadMoreError ? "Try again" : "Load more"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function openProduct(result: SearchResult) {
    Keyboard.dismiss();
    latestBarcode.current = result.barcode;
    setProduct(null);
    setProductError(null);
    setProductLoading(true);
    bottomSheetRef.current?.expand();

    try {
      const full = await fetchProduct(result.barcode);
      if (latestBarcode.current !== result.barcode) return;
      setProduct(full);
      if (full.rating.score !== null) addToHistory(full.barcode);
    } catch (err: unknown) {
      if (latestBarcode.current !== result.barcode) return;
      setProductError(
        err instanceof Error ? err.message : "Something went wrong",
      );
    } finally {
      if (latestBarcode.current === result.barcode) setProductLoading(false);
    }
  }

  function renderBody() {
    if (trimmed.length < MIN_QUERY_LENGTH) {
      return (
        <View style={styles.message}>
          <Ionicons name="search" size={36} color="#B5B2A8" />
          <Text style={styles.messageText}>
            Search by product name or brand.
          </Text>
        </View>
      );
    }
    if (isSearching) return <ResultsSkeleton />;
    if (current?.error) {
      return (
        <View style={styles.message}>
          <Text style={styles.messageText}>{current.error}</Text>
        </View>
      );
    }
    if (current?.results.length === 0 && !current.hasMore) {
      return (
        <View style={styles.message}>
          <Text style={styles.messageText}>
            No products found for &ldquo;{trimmed}&rdquo;.
          </Text>
        </View>
      );
    }
    return (
      <FlatList
        data={current?.results}
        keyExtractor={(item) => item.barcode}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListFooterComponent={renderFooter}
        renderItem={({ item }) => (
          <ProductRow
            name={item.name}
            score={item.score}
            imageUrl={item.image_url}
            onPress={() => openProduct(item)}
          >
            <Text style={rowStyles.subtitle} numberOfLines={1}>
              {item.quantity ? `${item.brand} · ${item.quantity}` : item.brand}
            </Text>
          </ProductRow>
        )}
      />
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="dark" />
      <View style={styles.searchRow}>
        <View style={styles.searchField}>
          <Ionicons name="search" size={18} color="#6B6B6B" />
          <TextInput
            ref={inputRef}
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Search products"
            placeholderTextColor="#8A8A8A"
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Search products"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={clearQuery}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={20} color="#8A8A8A" />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Text style={styles.cancel}>Cancel</Text>
        </TouchableOpacity>
      </View>

      {renderBody()}

      <ProductInfo
        isLoading={isProductLoading}
        data={product}
        bottomSheetRef={bottomSheetRef}
        error={productError}
        restrictions={restrictions}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white" },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  searchField: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    backgroundColor: "#F1EFE9",
    borderRadius: 22,
  },
  input: { flex: 1, fontSize: 16, color: "#141414" },
  footer: { alignItems: "center", gap: 8, paddingVertical: 8 },
  footerError: { fontSize: 14, color: "#3A3A3A", textAlign: "center" },
  loadMoreButton: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "#141414",
  },
  loadMoreText: { fontSize: 15, fontWeight: "700", color: "#141414" },
  cancel: { fontSize: 16, fontWeight: "600", color: "#141414" },
  list: { paddingHorizontal: 18, paddingTop: 4, gap: 10 },
  skeletonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: "#E5E3DC",
    borderRadius: 14,
  },
  message: {
    alignItems: "center",
    paddingTop: 120,
    paddingHorizontal: 32,
    gap: 12,
  },
  messageText: {
    fontSize: 15,
    color: "#3A3A3A",
    textAlign: "center",
    lineHeight: 22,
  },
});
