import ProductThumbnail from "@/components/ProductThumbnail";
import { getWarnings, Warning } from "@/restrictions";
import { Product, RatingBreakdown } from "@/types/product";
import { getScoreColor, getScoreTextColor } from "@/utils";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import BottomSheet, {
  BottomSheetScrollView,
  BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import { Skeleton } from "moti/skeleton";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface ProductInfoProps {
  bottomSheetRef: React.RefObject<BottomSheet | null>;
  data: Product | null;
  handleSheetChanges?: (index: number) => void;
  isLoading: boolean;
  error: string | null;
  restrictions: string[];
}

const skeletonColors = ["#E5E3DC", "#EDEBE4", "#E5E3DC"];

function getNutrientRows(product: Product) {
  const { nutrients } = product;
  // Nutrients are stored per 100g
  const perServing = (value: number) =>
    Math.round((value / 100) * (product.serving_quantity ?? 100));

  return [
    { label: "Calories", value: nutrients.calories === null ? "Unknown" : `${perServing(nutrients.calories)}` },
    { label: "Protein", value: nutrients.protein === null ? "Unknown" : `${perServing(nutrients.protein)}g` },
    {
      label: "Carbohydrates",
      value: `${perServing(nutrients.carbohydrates)}g`,
    },
    { label: "Fiber", value: `${perServing(nutrients.fiber)}g` },
    { label: "Sugars", value: `${perServing(nutrients.sugars)}g` },
    { label: "Saturated Fat", value: `${perServing(nutrients.saturated_fat)}g` },
    { label: "Sodium", value: `${perServing(nutrients.sodium * 1000)}mg` },
    { label: "Number of additives", value: `${product.additives_n}` },
  ];
}

function getScoreRows(product: Product, breakdown: RatingBreakdown) {
  const { nutrients } = product;
  const format = (value: number | null) => Math.round((value ?? 0) * 10) / 10;

  return [
    {
      label: "Calories",
      amount: `${format(nutrients.calories)}`,
      change: breakdown.calories,
    },
    {
      label: "Protein",
      amount: `${format(nutrients.protein)}g`,
      change: breakdown.protein,
    },
    {
      label: "Fiber",
      amount: `${format(nutrients.fiber)}g`,
      change: breakdown.fiber,
    },
    {
      label: "Sugars",
      amount: `${format(nutrients.sugars)}g`,
      change: breakdown.sugars,
    },
    {
      label: "Saturated Fat",
      amount: `${format(nutrients.saturated_fat)}g`,
      change: breakdown.saturated_fat,
    },
    {
      label: "Sodium",
      amount: `${Math.round(nutrients.sodium * 1000)}mg`,
      change: breakdown.sodium,
    },
  ];
}

function formatChange(change: number): string {
  if (change > 0) return `+${change}`;
  if (change < 0) return `\u2212${-change}`;
  return "0";
}

function getChangeColor(change: number): string {
  if (change > 0) return "#3D7A5C";
  if (change < 0) return "#C1473A";
  return "#6B6B6B";
}

function ScoreBreakdown({
  product,
  breakdown,
}: {
  product: Product;
  breakdown: RatingBreakdown;
}) {
  const { base, score } = product.rating;
  const rows = getScoreRows(product, breakdown);
  const total = rows.reduce((sum, row) => sum + row.change, base);

  return (
    <View style={styles.breakdown}>
      <Text style={styles.breakdownIntro}>
        Every food starts at {base}. It gains points for being low in calories
        and for having a lot of protein and fiber for its calories. It loses
        points for being high in calories, sugar, saturated fat or sodium.
        Amounts are per 100g.
      </Text>
      <View style={styles.nutrientRow}>
        <Text style={styles.nutrientLabel}>Starting score</Text>
        <Text style={styles.nutrientValue}>{base}</Text>
      </View>
      {rows.map((row) => (
        <View
          key={row.label}
          style={[styles.nutrientRow, styles.nutrientDivider]}
        >
          <Text style={styles.nutrientLabel}>
            {row.label} <Text style={styles.breakdownAmount}>{row.amount}</Text>
          </Text>
          <Text
            style={[styles.nutrientValue, { color: getChangeColor(row.change) }]}
          >
            {formatChange(row.change)}
          </Text>
        </View>
      ))}
      <View style={[styles.nutrientRow, styles.breakdownTotal]}>
        <Text style={styles.nutrientValue}>
          Diet score
          {total !== score && (
            <Text style={styles.breakdownAmount}>
              {total > 100 ? "  Highest is 100" : "  Lowest is 0"}
            </Text>
          )}
        </Text>
        <Text style={styles.nutrientValue}>{score}</Text>
      </View>
    </View>
  );
}

function WarningRow({ warning }: { warning: Warning }) {
  const color = warning.isDanger ? "#C1473A" : "#D9A441";

  return (
    <View style={[styles.card, styles.warning, { borderColor: color }]}>
      <View style={[styles.iconBadge, { backgroundColor: color }]}>
        <MaterialCommunityIcons
          name={warning.isDanger ? "close-thick" : "alert"}
          size={22}
          color={warning.isDanger ? "white" : "#141414"}
        />
      </View>
      <Text style={styles.warningText}>{warning.message}</Text>
    </View>
  );
}

function ProductSkeleton() {
  return (
    <View style={styles.skeleton}>
      <Skeleton
        colorMode="light"
        colors={skeletonColors}
        width={200}
        height={28}
        radius={4}
      />
      <Skeleton
        colorMode="light"
        colors={skeletonColors}
        width={"100%"}
        height={96}
        radius={14}
      />
      <Skeleton
        colorMode="light"
        colors={skeletonColors}
        width={"100%"}
        height={340}
        radius={14}
      />
    </View>
  );
}

function ProductDetails({
  product,
  restrictions,
}: {
  product: Product;
  restrictions: string[];
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const warnings = getWarnings(product, restrictions);
  const { score, breakdown } = product.rating;
  const serving =
    product.serving_size !== "unknown" ? product.serving_size : "100g";

  return (
    <>
      <View style={styles.header}>
        <ProductThumbnail uri={product.image_url} size={64} />
        <Text style={styles.nameText}>
          {product.name.charAt(0).toUpperCase() + product.name.slice(1)}
        </Text>
      </View>

      <View style={styles.card}>
        <TouchableOpacity
          style={styles.scoreCard}
          activeOpacity={0.6}
          disabled={!breakdown}
          accessibilityRole="button"
          accessibilityState={{ expanded: showBreakdown }}
          onPress={() => setShowBreakdown(!showBreakdown)}
        >
          <View
            style={[
              styles.scoreBadge,
              { backgroundColor: getScoreColor(score) },
            ]}
          >
            <Text
              style={[styles.scoreNumber, { color: getScoreTextColor(score) }]}
            >
              {score === null ? "?" : Math.round(score)}
            </Text>
          </View>
          <View style={styles.scoreTextContainer}>
            <Text style={styles.scoreLabel}>Diet score</Text>
            <Text style={styles.scoreDescription}>
              {!breakdown
                ? "Not enough data to score this product"
                : showBreakdown
                  ? "Hide the math"
                  : "Out of 100. See the math"}
            </Text>
          </View>
          {breakdown && (
            <MaterialCommunityIcons
              name={showBreakdown ? "chevron-up" : "chevron-down"}
              size={24}
              color="#6B6B6B"
            />
          )}
        </TouchableOpacity>
        {showBreakdown && breakdown && (
          <ScoreBreakdown product={product} breakdown={breakdown} />
        )}
      </View>

      {warnings.length > 0 && (
        <>
          <Text style={styles.sectionLabel}>YOUR RESTRICTIONS</Text>
          <View style={styles.warnings}>
            {warnings.map((warning) => (
              <WarningRow key={warning.message} warning={warning} />
            ))}
          </View>
        </>
      )}

      <Text style={styles.sectionLabel}>NUTRITION</Text>
      <Text style={styles.servingText}>Per {serving}</Text>
      <View style={[styles.card, styles.nutrients]}>
        {getNutrientRows(product).map((row, index) => (
          <View
            key={row.label}
            style={[styles.nutrientRow, index > 0 && styles.nutrientDivider]}
          >
            <Text style={styles.nutrientLabel}>{row.label}</Text>
            <Text style={styles.nutrientValue}>{row.value}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionLabel}>INGREDIENTS</Text>
      <View style={styles.ingredients}>
        <Text style={styles.ingredientsText}>
          {product.ingredients.length > 0
            ? product.ingredients.join(", ")
            : "No ingredient data available"}
        </Text>
      </View>
    </>
  );
}

export default function ProductInfo({
  bottomSheetRef,
  data,
  handleSheetChanges,
  isLoading,
  error,
  restrictions,
}: ProductInfoProps) {
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);

  // Start each product at the top, not where the last one was scrolled to
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [data]);

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={-1}
      snapPoints={["80%"]}
      enableDynamicSizing={false}
      onChange={handleSheetChanges}
      enablePanDownToClose
      handleIndicatorStyle={styles.handle}
    >
      <BottomSheetScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
      >
        {error && (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={40} color="#C1473A" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        {isLoading ? (
          <ProductSkeleton />
        ) : (
          data && (
            <ProductDetails
              key={data.barcode}
              product={data}
              restrictions={restrictions}
            />
          )
        )}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 60 },
  handle: { width: 40, backgroundColor: "#E5E3DC" },
  skeleton: { gap: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 16,
  },
  nameText: {
    flex: 1,
    fontSize: 26,
    fontWeight: "bold",
    color: "#141414",
  },
  card: {
    backgroundColor: "white",
    borderWidth: 1.5,
    borderColor: "#E5E3DC",
    borderRadius: 14,
  },
  scoreCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 14,
  },
  scoreBadge: {
    width: 68,
    height: 68,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  scoreNumber: { fontSize: 32, fontWeight: "800" },
  scoreTextContainer: { flex: 1 },
  scoreLabel: { fontSize: 18, fontWeight: "600", color: "#141414" },
  scoreDescription: { fontSize: 13, color: "#6B6B6B", marginTop: 2 },
  breakdown: { paddingHorizontal: 14, paddingBottom: 4 },
  breakdownIntro: {
    fontSize: 13,
    lineHeight: 19,
    color: "#6B6B6B",
    marginBottom: 6,
  },
  breakdownAmount: { fontSize: 13, color: "#6B6B6B" },
  breakdownTotal: { borderTopWidth: 1.5, borderTopColor: "#141414" },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 1.5,
    color: "#141414",
    marginTop: 28,
    marginBottom: 8,
  },
  warnings: { gap: 10 },
  warning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  warningText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#141414",
  },
  servingText: {
    fontSize: 13,
    color: "#6B6B6B",
    marginTop: -4,
    marginBottom: 10,
  },
  nutrients: { paddingHorizontal: 14 },
  nutrientRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
  },
  nutrientDivider: { borderTopWidth: 1, borderTopColor: "#E5E3DC" },
  nutrientLabel: { fontSize: 15, color: "#141414" },
  nutrientValue: { fontSize: 15, fontWeight: "700", color: "#141414" },
  ingredients: {
    padding: 14,
    backgroundColor: "#F1EFE9",
    borderRadius: 14,
  },
  ingredientsText: { fontSize: 14, lineHeight: 21, color: "#3A3A3A" },
  errorContainer: {
    alignItems: "center",
    paddingTop: 200,
    paddingHorizontal: 32,
    gap: 12,
  },
  errorText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#141414",
    textAlign: "center",
    lineHeight: 22,
  },
});
