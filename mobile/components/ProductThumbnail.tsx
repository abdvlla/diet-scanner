import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Image } from "expo-image";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

interface ProductThumbnailProps {
  uri: string | null;
  size: number;
  showPlaceholder?: boolean;
}

export default function ProductThumbnail({
  uri,
  size,
  showPlaceholder = false,
}: ProductThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const box = [styles.box, { width: size, height: size }];

  if (!uri || failed) {
    if (!showPlaceholder) return null;
    return (
      <View style={[box, styles.placeholder]}>
        <MaterialCommunityIcons
          name="food-outline"
          size={size * 0.5}
          color="#B5B2A8"
        />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={box}
      contentFit="contain"
      transition={150}
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 10,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#E5E3DC",
  },
  placeholder: {
    backgroundColor: "#F1EFE9",
    alignItems: "center",
    justifyContent: "center",
  },
});
