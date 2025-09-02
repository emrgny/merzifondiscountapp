import AsyncStorage from "@react-native-async-storage/async-storage";
import GetUserInfoRequest from "../../../api/Services/UserInfoRequests/GetUserInfoRequest";
import { clearUserInfo, setUserInfo } from "./UserInfoSlicer";
import { jwtDecode } from "jwt-decode";

const GetUserInfo = () => async (dispatch) => {
  try {
    const token = await AsyncStorage.getItem("token");
    if (!token) {
      dispatch(clearUserInfo()); // token yoksa reset
      return;
    }

    const decoded = jwtDecode(token);
    const response = await GetUserInfoRequest(decoded.sub);
    dispatch(setUserInfo(response));
  } catch (error) {
    console.error("Kullanıcı bilgileri alınırken axios hatası geldi:", error); // Log the error
  } finally {
  }
};

export default GetUserInfo;
