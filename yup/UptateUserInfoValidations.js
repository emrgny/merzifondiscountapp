// validationSchemas.js
import * as Yup from "yup";
const UpdateUserInfoValidations = Yup.object().shape({
  name: Yup.string().required("İsim zorunludur."),
  surname: Yup.string().required("Soyisim zorunludur."),
  email: Yup.string()
    .email("Geçerli bir email giriniz.")
    .required("Email zorunludur."),
  phoneNumber: Yup.string()
    .nullable()
    .notRequired()
    .test(
      "min-length",
      "Telefon numarası en az 10 karakter olmalı.",
      (value) => !value || value.length >= 10
    ),

  gender: Yup.string()
    .oneOf(
      ["Erkek", "Kadın", "Belirtmek İstemiyorum"],
      "Geçerli bir cinsiyet seçiniz."
    )
    .required("Cinsiyet zorunludur."),
});
export default UpdateUserInfoValidations;
