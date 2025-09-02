import GetAdvertisements from "../AdvertisementService/GetAllAdvertisementServices/GetAdvertisementsAction";
import GetCompanies from "../CompanyServices/GetAllCompaniesServices/GetCompaniesAction";
import GetCoupons from "../CouponService/GetAllCouponService/GetCouponsAction";
import GetUserInfo from "../UserInfoService/UserInfoAction";

const EntranceApiRequests = async (dispatch) => {
  try {
    // API isteklerini sırayla yap
    await dispatch(GetAdvertisements());

    await dispatch(GetCompanies());

    await dispatch(GetUserInfo());

    await dispatch(GetCoupons()); // sub parametresini veriyoruz

    return true;

    // Token içinden sub değerini al
  } catch (error) {
    console.error("EntranceApiRequests hata:", error);
    return false;
  }
};

export default EntranceApiRequests;
