import { getRestrictions, saveRestrictions } from "@/restrictions";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";

interface DietaryOption {
  name: string;
  description: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
}

const ALLERGIES: DietaryOption[] = [
  {
    name: "Peanut Allergy",
    description: "Warns about peanuts and foods that may contain traces",
    icon: "peanut",
    color: "#C1473A",
  },
];

const DIETS: DietaryOption[] = [
  {
    name: "Vegetarian",
    description: "No meat, poultry or fish",
    icon: "food-drumstick-off",
    color: "#3D7A5C",
  },
  {
    name: "Vegan",
    description: "No animal products, including dairy, eggs and honey",
    icon: "sprout",
    color: "#3D7A5C",
  },
];

function OptionRow({
  option,
  isEnabled,
  onToggle,
}: {
  option: DietaryOption;
  isEnabled: boolean;
  onToggle: () => void;
}) {
  return (
    <View style={[styles.row, isEnabled && { borderColor: option.color }]}>
      <View style={[styles.iconBadge, { backgroundColor: option.color }]}>
        <MaterialCommunityIcons name={option.icon} size={22} color="white" />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.rowLabel}>{option.name}</Text>
        <Text style={styles.rowDescription}>{option.description}</Text>
      </View>
      <Switch
        value={isEnabled}
        onValueChange={onToggle}
        trackColor={{ false: "#E5E3DC", true: "#3D7A5C" }}
        thumbColor="#FAFAF7"
      />
    </View>
  );
}

export default function DietaryRestrictions() {
  const [enabled, setEnabled] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle("dark");
    }, []),
  );

  useEffect(() => {
    getRestrictions().then(setEnabled);
  }, []);

  function toggleOption(option: string) {
    const updated = enabled.includes(option)
      ? enabled.filter((item) => item !== option)
      : [...enabled, option];

    setEnabled(updated);
    saveRestrictions(updated);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>Dietary Restrictions</Text>
      <Text style={styles.subheader}>
        We&apos;ll warn you when a food you scan doesn&apos;t fit your diet.
      </Text>

      <Text style={styles.sectionLabel}>ALLERGIES</Text>
      {ALLERGIES.map((option) => (
        <OptionRow
          key={option.name}
          option={option}
          isEnabled={enabled.includes(option.name)}
          onToggle={() => toggleOption(option.name)}
        />
      ))}

      <Text style={styles.sectionLabel}>DIETS</Text>
      {DIETS.map((option) => (
        <OptionRow
          key={option.name}
          option={option}
          isEnabled={enabled.includes(option.name)}
          onToggle={() => toggleOption(option.name)}
        />
      ))}

      <Text style={styles.sectionLabel}>HOW WARNINGS WORK</Text>
      <View style={styles.legend}>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: "#C1473A" }]} />
          <Text style={styles.legendText}>Red: the food doesn&apos;t fit</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: "#D9A441" }]} />
          <Text style={styles.legendText}>
            Yellow: it might not fit, or there isn&apos;t enough data to check
          </Text>
        </View>
      </View>

      <View style={styles.disclaimer}>
        <MaterialCommunityIcons
          name="information-outline"
          size={20}
          color="#6B6B6B"
        />
        <Text style={styles.disclaimerText}>
          Warnings use data from Open Food Facts, which is added by the public
          and can be incomplete or out of date. Always check the label, and
          don&apos;t rely on this app alone for a serious allergy.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAF7" },
  content: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 60 },
  header: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#141414",
  },
  subheader: {
    fontSize: 15,
    color: "#6B6B6B",
    marginTop: 4,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 1.5,
    color: "#141414",
    marginTop: 28,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    marginBottom: 10,
    backgroundColor: "white",
    borderWidth: 1.5,
    borderColor: "#E5E3DC",
    borderRadius: 14,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#141414",
  },
  rowDescription: {
    fontSize: 13,
    color: "#6B6B6B",
    marginTop: 2,
  },
  legend: {
    gap: 10,
    padding: 14,
    backgroundColor: "white",
    borderWidth: 1.5,
    borderColor: "#E5E3DC",
    borderRadius: 14,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    flex: 1,
    fontSize: 14,
    color: "#3A3A3A",
  },
  disclaimer: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
    padding: 14,
    backgroundColor: "#F1EFE9",
    borderRadius: 14,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: "#6B6B6B",
  },
});
