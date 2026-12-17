import { useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";

const Profile = () => {
  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle("light");
    }, []),
  );

  return (
    <View style={styles.container}>
      <Text>Profile</Text>
    </View>
  );
};

export default Profile;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAF7" },
});
