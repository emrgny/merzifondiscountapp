// screens/AuthScreens/SignOutScreen.tsx (veya .jsx)
import React, { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useDispatch } from "react-redux";
import {
  useNavigation,
  DrawerActions,
  CommonActions,
} from "@react-navigation/native";
// İsteğe bağlı: import { clearUserInfo } from "..."; import { clearCoupons } from "...";

const SignOutScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  useEffect(() => {
    const signOut = async () => {
      try {
        // 1) Drawer’ı kapat (estetik)
        navigation.dispatch(DrawerActions.closeDrawer());

        // 2) Token ve diğerleri
        await AsyncStorage.multiRemove(["token", "userId"]);

        // 3) Redux temizliği (varsa)
        // dispatch(clearUserInfo());
        // dispatch(clearCoupons());

        // 4) Root Stack’i resetle → Login
        const parent = navigation.getParent(); // Drawer'ın üstündeki Stack
        if (parent) {
          parent.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: "Login" }],
            })
          );
        } else {
          // Yedek: aynı navigator’da reset
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: "Login" }],
            })
          );
        }
      } catch (e) {
        // Sessizce geç; istersen logla
        console.warn("signOut error:", e);
      }
    };

    signOut();
  }, [navigation, dispatch]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#FF7518" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
});

export default SignOutScreen;
