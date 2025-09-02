import { registerRootComponent } from "expo";

import App from "./App";
import messaging from "@react-native-firebase/messaging";

// Android: uygulama arka planda/kapalıyken gelen FCM mesajları
messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  // BG mesaj geldiğinde istersen log / işlem yap
  // console.log('BG message:', remoteMessage);
});
registerRootComponent(App);
