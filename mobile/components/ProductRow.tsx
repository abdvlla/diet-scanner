import ProductThumbnail from "@/components/ProductThumbnail";
import { getScoreColor, getScoreTextColor } from "@/utils";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface ProductRowProps {
  name: string;
  score: number | null;
  imageUrl: string | null;
  onPress: () => void;
  children?: React.ReactNode;
}

export default function ProductRow({
  name,
  score,
  imageUrl,
  onPress,
  children,
}: ProductRowProps) {
  return (
    <TouchableOpacity style={styles.item} activeOpacity={0.6} onPress={onPress}>
      <View
        style={[styles.scoreBadge, { backgroundColor: getScoreColor(score) }]}
      >
        <Text style={[styles.score, { color: getScoreTextColor(score) }]}>
          {score === null ? "?" : Math.round(score)}
        </Text>
      </View>
      <ProductThumbnail uri={imageUrl} size={44} showPlaceholder />
      <View style={styles.textContainer}>
        <Text style={styles.name} numberOfLines={1}>
          {name.charAt(0).toUpperCase() + name.slice(1)}
        </Text>
        {children}
      </View>
      <MaterialIcons name="chevron-right" size={20} color="#6B6B6B" />
    </TouchableOpacity>
  );
}

export const rowStyles = StyleSheet.create({
  subtitle: { fontSize: 13, color: "#6B6B6B", marginTop: 2 },
});

const styles = StyleSheet.create({
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    backgroundColor: "white",
    borderWidth: 1.5,
    borderColor: "#E5E3DC",
    borderRadius: 14,
  },
  scoreBadge: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  score: { fontSize: 18, fontWeight: "800" },
  textContainer: { flex: 1 },
  name: { fontSize: 16, fontWeight: "600", color: "#141414" },
});
