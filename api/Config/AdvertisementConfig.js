import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const ADVERTISEMENT_BASE_URL =
  "https://advertisement.merzifon-indirim.com";

const AdvertisementApiClient = axios.create({
  baseURL: ADVERTISEMENT_BASE_URL, // BURADA /api YOK !!!
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

AdvertisementApiClient.interceptors.request.use(async (config) => {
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

AdvertisementApiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ECONNABORTED") {
      console.log("İstek zaman aşımına uğradı");
    }
    return Promise.reject(error);
  }
);

export default AdvertisementApiClient;
//adveritsement api client
