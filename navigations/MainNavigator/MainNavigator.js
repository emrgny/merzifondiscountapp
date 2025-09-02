import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import DrawerNavigator from "../AppNavigator/DrawerNavigator";
import LoginScreen from "../../screens/AuthScreens/LoginScreen";
import RegisterScreen from "../../screens/AuthScreens/RegisterScreen";
import AdvertisementDetail from "../../screens/StackScreens/HomePartStack/AdvertisementDetail";
import ChangePasswordScreen from "../../screens/StackScreens/ProfilePartStack/ChangePasswordScreen";
import CompanyAdvertisementsScreen from "../../screens/StackScreens/DealersPartStack/CompanyAdvertisementsScreen";

const Stack = createStackNavigator();

export default function MainNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Drawer"
        screenOptions={{ headerShown: false }}
      >
        {/* Drawer hep ilk açılacak */}
        <Stack.Screen name="Drawer" component={DrawerNavigator} />

        {/* Drawer dışından açılacak diğer sayfalar */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen
          name="AdvertisementDetail"
          component={AdvertisementDetail}
        />
        <Stack.Screen
          name="ChangePasswordScreen"
          component={ChangePasswordScreen}
        />
        <Stack.Screen
          name="CompanyAdvertisementsScreen"
          component={CompanyAdvertisementsScreen}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
