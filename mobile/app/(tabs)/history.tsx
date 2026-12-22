import { fetchProducts } from "@/api";
import ProductInfo from "@/components/ProductInfo";
import ProductRow from "@/components/ProductRow";
import { getRestrictions, getWarnings } from "@/restrictions";
import { getHistory, removeFromHistory } from "@/scanHistory";
import { Product } from "@/types/product";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import BottomSheet from "@gorhom/bottom-sheet";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Skeleton } from "moti/skeleton";
import React, { useCallback, useRef, useState } from "react";
import {
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";

const skeletonColors = ["#E5E3DC", "#EDEBE4", "#E5E3DC"];

interface HistoryItem {
  product: Product;
  viewedAt: number;
}

interface HistorySection {
  title: string;
  data: HistoryItem[];
}

function dayLabel(time: number): string {
  const day = new Date(time);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (day.toDateString() === today.toDateString()) return "Today";
  if (day.toDateString() === yesterday.toDateString()) return "Yesterday";
  return day.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: day.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

function groupByDay(items: HistoryItem[]): HistorySection[] {
  const sections: HistorySection[] = [];
  for (const item of items) {
    const title = dayLabel(item.viewedAt);
    const last = sections[sections.length - 1];
    if (last?.title === title) last.data.push(item);
    else sections.push({ title, data: [item] });
  }
  return sections;
}

function HistorySkeleton() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <View key={i} style={[styles.skeletonRow, styles.rowSpacing]}>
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
            width={150}
            height={18}
            radius={4}
          />
        </View>
      ))}
    </>
  );
}

function HistoryRow({
  item,
  restrictions,
  onPress,
  onRemove,
}: {
  item: HistoryItem;
  restrictions: string[];
  onPress: () => void;
  onRemove: () => void;
}) {
  const { product } = item;
  const warnings = getWarnings(product, restrictions);
  const time = new Date(item.viewedAt).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <ReanimatedSwipeable
      containerStyle={styles.rowSpacing}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={() => (
        <TouchableOpacity
          style={styles.removeAction}
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${product.name} from history`}
        >
          <MaterialIcons name="delete-outline" size={22} color="white" />
          <Text style={styles.removeText}>Remove</Text>
        </TouchableOpacity>
      )}
    >
      <ProductRow
        name={product.name}
        score={product.rating.score}
        imageUrl={product.image_url}
        onPress={onPress}
      >
        <Text style={styles.time}>{time}</Text>
        {warnings.map((warning) => (
          <View key={warning.message} style={styles.warningRow}>
            <View
              style={[
                styles.warningDot,
                { backgroundColor: warning.isDanger ? "#C1473A" : "#D9A441" },
              ]}
            />
            <Text style={styles.warningText}>{warning.message}</Text>
          </View>
        ))}
      </ProductRow>
    </ReanimatedSwipeable>
  );
}

export default function History() {
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restrictions, setRestrictions] = useState<string[]>([]);
  const bottomSheetRef = useRef<BottomSheet>(null);
  const router = useRouter();

  const loadHistory = useCallback(async () => {
    try {
      setError(null);
      const entries = await getHistory();
      const products = await fetchProducts(entries.map((e) => e.barcode));
      const byBarcode = new Map(products.map((p) => [p.barcode, p]));
      setItems(
        entries.flatMap((entry) => {
          const found = byBarcode.get(entry.barcode);
          return found && found.rating.score !== null
            ? [{ product: found, viewedAt: entry.viewedAt }]
            : [];
        }),
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle("dark");
      getRestrictions().then(setRestrictions);
      loadHistory();
    }, [loadHistory]),
  );

  function retry() {
    setItems(null);
    loadHistory();
  }

  function handleRemove(barcode: string) {
    setItems((current) =>
      current
        ? current.filter((item) => item.product.barcode !== barcode)
        : current,
    );
    removeFromHistory(barcode);
  }

  function handleDisplaySheet(product: Product) {
    setProduct(product);
    bottomSheetRef.current?.expand();
  }

  const isLoading = items === null && !error;

  function renderEmpty() {
    if (isLoading) return <HistorySkeleton />;
    if (error) {
      return (
        <View style={styles.emptyStateContainer}>
          <Text style={styles.emptyText}>
            Couldn&apos;t load your history: {error}
          </Text>
          <TouchableOpacity style={styles.scanButton} onPress={retry}>
            <Text style={styles.scanButtonText}>Reload history</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View style={styles.emptyStateContainer}>
        <Text style={styles.emptyText}>
          Products you scan or open from search will show up here.
        </Text>
        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => router.push("/")}
        >
          <Text style={styles.scanButtonText}>Scan your first product</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <SectionList
        style={styles.container}
        contentContainerStyle={styles.content}
        sections={error ? [] : groupByDay(items ?? [])}
        keyExtractor={(item) => item.product.barcode}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <>
            <Text style={styles.header}>History</Text>
            <Text style={styles.subheader}>
              Tap a product to see its score and nutrition. Swipe left to remove
              it.
            </Text>
          </>
        }
        ListEmptyComponent={renderEmpty()}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionLabel}>{section.title.toUpperCase()}</Text>
        )}
        renderItem={({ item }) => (
          <HistoryRow
            item={item}
            restrictions={restrictions}
            onPress={() => handleDisplaySheet(item.product)}
            onRemove={() => handleRemove(item.product.barcode)}
          />
        )}
      />
      <ProductInfo
        isLoading={false}
        data={product}
        bottomSheetRef={bottomSheetRef}
        error={null}
        restrictions={restrictions}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white" },
  content: { paddingHorizontal: 18, paddingTop: 100, paddingBottom: 40 },
  header: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#141414",
  },
  subheader: {
    fontSize: 15,
    color: "#6B6B6B",
    marginTop: 4,
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 1.5,
    color: "#141414",
    marginTop: 12,
    marginBottom: 8,
  },
  rowSpacing: { marginBottom: 10 },
  skeletonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: "#E5E3DC",
    borderRadius: 14,
  },
  time: { fontSize: 13, color: "#6B6B6B", marginTop: 2 },
  removeAction: {
    width: 96,
    marginLeft: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    backgroundColor: "#C1473A",
    borderRadius: 14,
  },
  removeText: { color: "white", fontSize: 13, fontWeight: "700" },
  warningRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  warningDot: { width: 8, height: 8, borderRadius: 4 },
  warningText: { flex: 1, fontSize: 13, color: "#6B6B6B" },
  emptyText: {
    fontSize: 14,
    color: "#3A3A3A",
    textAlign: "center",
    marginTop: 40,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 200,
    gap: 16,
  },
  scanButton: {
    backgroundColor: "#141414",
    padding: 14,
    borderRadius: 22,
  },
  scanButtonText: {
    color: "#FAFAF7",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
