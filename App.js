import React, { useEffect, useRef, useState } from "react";
import { Platform, Linking, Alert } from "react-native";
import { Provider } from "react-redux";
import Store from "./store-data/redux-reducer/Store";
import MainNavigator from "./navigations/MainNavigator/MainNavigator";

import messaging from "@react-native-firebase/messaging";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";

// iOS foreground bildirim davranışı
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const [fcmToken, setFcmToken] = useState(null);
  const [badgeCount, setBadgeCount] = useState(0);

  async function setBadge(count) {
    setBadgeCount(count);
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (e) {
      console.log("setBadgeCountAsync error:", e?.message);
    }
  }
  async function incBadge() {
    await setBadge(badgeCount + 1);
  }
  async function clearBadge() {
    await setBadge(0);
  }
  useEffect(() => {
    (async () => {
      // --- ANDROID ---
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
          name: "Genel",
          importance: Notifications.AndroidImportance.MAX,
        });

        let expoPerm = await Notifications.getPermissionsAsync();
        if (expoPerm.status !== "granted") {
          expoPerm = await Notifications.requestPermissionsAsync();
        }
        console.log("[ANDROID] expo-notifications perm:", expoPerm);

        if (expoPerm.status !== "granted") {
          Alert.alert(
            "Bildirim izni kapalı",
            "Ayarlar > Bildirimler bölümünden izin ver.",
            [{ text: "Ayarları Aç", onPress: () => Linking.openSettings() }]
          );
          return;
        }
      }

      // --- iOS ---
      if (Platform.OS === "ios") {
        // 1) Apple izin penceresi (expo-notifications)
        let expoPerm = await Notifications.getPermissionsAsync();
        if (expoPerm.status !== "granted") {
          expoPerm = await Notifications.requestPermissionsAsync();
        }
        console.log("[iOS] expo-notifications perm:", expoPerm);

        if (expoPerm.status !== "granted") {
          Alert.alert(
            "Bildirim izni kapalı",
            "Ayarlar > Bildirimler bölümünden izin ver.",
            [{ text: "Ayarları Aç", onPress: () => Linking.openSettings() }]
          );
          return;
        }

        // 2) FCM özel izin
        const authStatus = await messaging().requestPermission();
        console.log("[iOS] messaging authStatus:", authStatus);
        const enabled =
          authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
          authStatus === messaging.AuthorizationStatus.PROVISIONAL;
        if (!enabled) {
          Alert.alert(
            "Bildirim izni reddedildi",
            "Ayarlar > Bildirimler bölümünden izin ver.",
            [{ text: "Ayarları Aç", onPress: () => Linking.openSettings() }]
          );
          return;
        }

        // 3) Remote messages kaydı
        await messaging().setAutoInitEnabled(true);
        await messaging().registerDeviceForRemoteMessages();

        // 4) APNs token teşhis logları
        try {
          const apns = await Notifications.getDevicePushTokenAsync();
          console.log("[iOS] APNs token:", apns?.data);
        } catch (e) {
          console.log("[iOS] APNs token error:", e);
        }
        try {
          const apns2 = await messaging().getAPNSToken();
          console.log("[iOS] RNFB getAPNSToken():", apns2);
        } catch (e) {
          console.log("[iOS] RNFB getAPNSToken() error:", e);
        }

        // 5) *** BURAYA RESET BLOĞU KOYDUM ***
        try {
          console.log("[iOS] reset remote messages...");
          await messaging().deleteToken();
          try {
            await messaging().unregisterDeviceForRemoteMessages();
          } catch (_) {}
          await messaging().registerDeviceForRemoteMessages();
          const isReg = await messaging().isDeviceRegisteredForRemoteMessages();
          console.log("[iOS] isDeviceRegisteredForRemoteMessages:", isReg);

          const t2 = await messaging().getToken();
          console.log("[iOS] FCM token (after reset):", t2);
          setFcmToken(t2);
        } catch (e) {
          console.log("[iOS] reset error:", e);
        }
        // *** RESET BLOĞU BİTTİ ***
      }

      if (!Device.isDevice) {
        console.log("Simülatörde push token alınamaz.");
        return;
      }

      // ---- FCM TOKEN (retry'li) ----
      async function fetchFcmTokenWithRetry(retry = 0) {
        try {
          const t = await messaging().getToken();
          if (t) {
            console.log(`[${Platform.OS.toUpperCase()}] FCM token:`, t);
            setFcmToken(t);
            return t;
          }
          throw new Error("Empty token");
        } catch (err) {
          console.log(`getToken error (try ${retry}):`, err?.message || err);
          if (retry < 3) {
            await new Promise((r) => setTimeout(r, 1500));
            return fetchFcmTokenWithRetry(retry + 1);
          }
          return null;
        }
      }
      await fetchFcmTokenWithRetry();

      // Foreground mesaj → local notification
      const fgUnsubscribe = messaging().onMessage(async (remoteMessage) => {
        await incBadge();
        await showLocalNotificationFromRemote(remoteMessage);
      });

      // Token yenilenirse
      const tokenSub = messaging().onTokenRefresh(async (newToken) => {
        setFcmToken(newToken);
        console.log(
          `[${Platform.OS.toUpperCase()}] Token yenilendi:`,
          newToken
        );
      });

      // Bildirime tıklama (app açıkken)
      const respSub = Notifications.addNotificationResponseReceivedListener(
        async () => {
          await clearBadge();
        }
      );

      // Arka planda tıklama
      const openedSub = messaging().onNotificationOpenedApp((remoteMessage) => {
        console.log("Notification opened (BG):", remoteMessage?.data);
      });

      // Kapalıyken tıklayıp açma
      const initial = await messaging().getInitialNotification();
      if (initial) {
        console.log("Notification opened (CLOSED):", initial?.data);
      }

      return () => {
        fgUnsubscribe();
        tokenSub();
        respSub.remove();
        openedSub();
      };
    })();
  }, []);

  return (
    <Provider store={Store}>
      <MainNavigator />
    </Provider>
  );
}

// Foreground'da gelen FCM mesajını local notification olarak göster
async function showLocalNotificationFromRemote(remoteMessage) {
  const title =
    remoteMessage?.notification?.title ||
    remoteMessage?.data?.title ||
    "Bildirim";
  const body =
    remoteMessage?.notification?.body ||
    remoteMessage?.data?.body ||
    "Yeni mesaj";

  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: remoteMessage?.data ?? {} },
    trigger: null, // hemen
  });
}
