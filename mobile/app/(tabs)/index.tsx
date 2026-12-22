import { fetchProduct } from "@/api";
import { Overlay } from "@/components/Overlay";
import ProductInfo from "@/components/ProductInfo";
import { getRestrictions } from "@/restrictions";
import { addToHistory } from "@/scanHistory";
import { Product } from "@/types/product";
import BottomSheet from "@gorhom/bottom-sheet";
import {
  BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from "expo-camera";
import { Stack, useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { Button, Platform, StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [data, setData] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [flashMode, setFlashMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restrictions, setRestrictions] = useState<string[]>([]);

  const barcodeLock = useRef(false);
  const bottomSheetRef = useRef<BottomSheet>(null);
  const router = useRouter();
  // The camera stays on under other screens, so ignore barcodes it sees there
  const isFocused = useIsFocused();

  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle("light");
      getRestrictions().then(setRestrictions);
    }, []),
  );

  const handleSheetChanges = useCallback((index: number) => {
    if (index === -1) {
      barcodeLock.current = false;
      setData(null);
      console.log("barcode lock", barcodeLock.current);
      setError(null);
    }
  }, []);

  if (!permission) {
    // Camera permissions are still loading.
    return <View />;
  }

  if (!permission.granted) {
    // Camera permissions are not granted yet.
    return (
      <View style={styles.container}>
        <Text style={styles.message}>
          We need your permission to show the camera
        </Text>
        <Button onPress={requestPermission} title="grant permission" />
      </View>
    );
  }

  const toggleFlashMode = () => {
    setFlashMode(!flashMode);
  };

  async function handleBarcodeScanned(
    result: BarcodeScanningResult,
  ): Promise<void> {
    if (barcodeLock.current) return;
    barcodeLock.current = true;

    setError(null);
    setFlashMode(false);
    setIsLoading(true);

    bottomSheetRef.current?.expand();

    try {
      const product = await fetchProduct(result.data);
      setData(product);
      if (product.rating.score !== null) addToHistory(product.barcode);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <Stack.Screen
        options={{
          title: "Scan",
          headerShown: false,
        }}
      />
      {Platform.OS === "android" ? <StatusBar hidden /> : null}
      <CameraView
        style={styles.camera}
        facing={"back"}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"],
        }}
        onBarcodeScanned={isFocused ? handleBarcodeScanned : undefined}
        enableTorch={flashMode}
      />
      <Overlay
        toggleFlashMode={toggleFlashMode}
        flashMode={flashMode}
        onSearchPress={() => {
          setFlashMode(false);
          router.push("/search");
        }}
      />
      <ProductInfo
        isLoading={isLoading}
        handleSheetChanges={handleSheetChanges}
        data={data}
        bottomSheetRef={bottomSheetRef}
        error={error}
        restrictions={restrictions}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
  },
  message: {
    textAlign: "center",
    paddingBottom: 10,
  },
  camera: {
    flex: 1,
  },
});
