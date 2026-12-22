import {
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type OverlayProps = {
  toggleFlashMode: () => void;
  flashMode: boolean;
  onSearchPress: () => void;
};

const { width, height } = Dimensions.get("window");

const innerDimension = 300;
const innerRadius = 50;

const borderSize = Math.max(width, height);

export const Overlay = ({
  toggleFlashMode,
  flashMode,
  onSearchPress,
}: OverlayProps) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={styles.window} pointerEvents="none" />

      <View style={styles.hint} pointerEvents="none">
        <View style={styles.hintRow}>
          <MaterialCommunityIcons name="barcode" size={22} color="#FAFAF7" />
          <Text style={styles.hintTitle}>Scan a barcode</Text>
        </View>
        <Text style={styles.hintText}>
          Line up the barcode on a food package inside the frame
        </Text>
      </View>

      <View style={[styles.topBar, { top: insets.top + 12 }]}>
        <TouchableOpacity
          style={styles.searchBar}
          activeOpacity={0.7}
          onPress={onSearchPress}
          accessibilityRole="search"
          accessibilityLabel="Search products"
        >
          <Ionicons name="search" size={18} color="#FAFAF7" />
          <Text style={styles.searchText}>Search products</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.flashButton}
          onPress={toggleFlashMode}
          accessibilityRole="button"
          accessibilityLabel={flashMode ? "Turn flash off" : "Turn flash on"}
        >
          <Ionicons
            name={flashMode ? "flash" : "flash-off"}
            size={20}
            color="white"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  window: {
    position: "absolute",
    left: width / 2 - innerDimension / 2 - borderSize,
    top: height / 2 - innerDimension / 2 - borderSize,
    width: innerDimension + borderSize * 2,
    height: innerDimension + borderSize * 2,
    borderWidth: borderSize,
    borderRadius: innerRadius + borderSize,
    borderColor: "rgba(0, 0, 0, 0.5)",
  },
  hint: {
    position: "absolute",
    top: height / 2 + innerDimension / 2 + 24,
    left: 32,
    right: 32,
    alignItems: "center",
    gap: 6,
  },
  hintRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  hintTitle: { color: "#FAFAF7", fontSize: 18, fontWeight: "700" },
  hintText: {
    color: "rgba(250,250,247,0.8)",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  topBar: {
    position: "absolute",
    left: 18,
    right: 18,
    flexDirection: "row",
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 16,
    backgroundColor: "rgba(20,20,20,0.6)",
    borderRadius: 22,
  },
  searchText: {
    color: "#FAFAF7",
    fontSize: 15,
    fontWeight: "500",
  },
  flashButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(20,20,20,0.6)",
    borderRadius: 22,
  },
});
