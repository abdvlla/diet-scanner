import {
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

type OverlayProps = {
  toggleFlashMode: () => void;
  flashMode: boolean;
};

const { width, height } = Dimensions.get("window");

const innerDimension = 300;
const innerRadius = 50;

const borderSize = Math.max(width, height);

export const Overlay = ({ toggleFlashMode, flashMode }: OverlayProps) => {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={styles.window} pointerEvents="none" />

      <TouchableOpacity style={styles.flashButton} onPress={toggleFlashMode}>
        <View style={styles.flashButtonRow}>
          <Ionicons
            name={flashMode ? "flash" : "flash-off"}
            size={16}
            color="white"
          />
          <Text style={styles.flashButtonText}>
            {flashMode ? "Flash On" : "Flash Off"}
          </Text>
        </View>
      </TouchableOpacity>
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
  flashButton: {
    position: "absolute",
    top: 60,
    right: 24,
    backgroundColor: "rgba(20,20,20,0.6)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  flashButtonText: {
    color: "#FAFAF7",
    fontWeight: "600",
    fontSize: 13,
  },
  flashButtonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
