import AuthApiClient from "../../Config/AuthConfig.js";

const ChangePasswordRequest = async (userData) => {
  console.log("ChangePasswordRequest called with data:", userData);
  const response = await AuthApiClient.post(
    "/api/ClientUser/ChangePassword",
    userData
  );
  console.log("ChangePasswordRequest response:", response.data);
  return response.data;
};

export default ChangePasswordRequest;
