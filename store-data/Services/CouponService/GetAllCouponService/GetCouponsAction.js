import { jwtDecode } from "jwt-decode";
import GetCouponsRequest from "../../../../api/Services/CouponRequests/GetCouponRequest";
import { clearCoupons, setCoupons } from "./GetCouponsSlicer";
import AsyncStorage from "@react-native-async-storage/async-storage";

const GetCoupons = () => async (dispatch) => {
  try {
    const token = await AsyncStorage.getItem("token");
    if (!token) {
      dispatch(clearCoupons()); // token yoksa boş array
      return;
    }

    const decoded = jwtDecode(token);
    const response = await GetCouponsRequest(decoded.sub);
    dispatch(setCoupons(response));
  } catch (error) {
    console.error("Kullanıcı bilgileri alınırken axios hatası geldi:", error); // Log the error
  } finally {
  }
};

export default GetCoupons;
