import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const USER_INFO_BASE_URL = "https://userinfo.merzifon-indirim.com";

const UserInfoApiClient = axios.create({
  baseURL: USER_INFO_BASE_URL, // BURADA /api YOK !!!
  timeout: 30000,
});

UserInfoApiClient.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.error("Token alınırken sorun oluştu", error);
  }
  return config;
});

UserInfoApiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ECONNABORTED") {
      console.log("İstek zaman aşımına uğradı");
    }
    return Promise.reject(error);
  }
);

export default UserInfoApiClient;
