import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Linking,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { launchImageLibrary } from "react-native-image-picker";
import { useDispatch, useSelector } from "react-redux";
import AsyncStorage from "@react-native-async-storage/async-storage";
import GetUserInfo from "../../store-data/Services/UserInfoService/UserInfoAction";
import GenderDropdown from "../../components/DropDowns/ProfileScreen/GenderDropdown";
import UpdateUserInfoRequest from "../../api/Services/UserInfoRequests/UpdateUserInfoRequest";
import { RefreshControl } from "react-native-gesture-handler";
import { useNavigation } from "@react-navigation/native";
import { USER_INFO_BASE_URL } from "../../api/Config/UserInfoConfig";
import UpdateUserInfoValidations from "../../yup/UptateUserInfoValidations";

const ProfileScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const userInfo = useSelector((state) => state.UserInfo);

  const [refreshing, setRefreshing] = useState(false);
  const [updateState, setUpdateState] = useState(false); // submit sırasında disable
  const [authToken, setAuthToken] = useState(undefined); // undefined = yükleniyor
  const isAuthed = !!authToken;

  const [formData, setFormData] = useState({
    id: null,
    identityId: "",
    createTime: null,
    imagePath: "",
    name: "",
    surname: "",
    email: "",
    gender: "",
    birthDate: "",
    phoneNumber: "",
  });

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [imageUri, setImageUri] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const t = await AsyncStorage.getItem("token");
        setAuthToken(t);
      } catch (e) {
        console.warn("Token okunamadı:", e);
        setAuthToken(null);
      }
    })();
  }, []);

  useEffect(() => {
    onRefresh();
  }, []);

  useEffect(() => {
    if (userInfo) {
      setFormData({
        id: userInfo.id,
        identityId: userInfo.identityId,
        createTime: userInfo.createTime || null,
        imagePath: userInfo.imagePath || "",
        name: userInfo.name || "",
        surname: userInfo.surname || "",
        email: userInfo.email || "",
        gender: userInfo.gender || "",
        birthDate: userInfo.birthDate || "",
        phoneNumber: userInfo.phoneNumber || "",
      });
      if (userInfo.imagePath) {
        setImageUri(USER_INFO_BASE_URL + userInfo.imagePath);
      }
    }
  }, [userInfo]);

  const handleInputChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setFormData((prev) => ({
        ...prev,
        birthDate: selectedDate.toISOString(),
      }));
    }
  };

  const handleImagePick = () => {
    if (!isAuthed) return;
    launchImageLibrary({ mediaType: "photo" }, (response) => {
      if (!response.didCancel && response.assets && response.assets[0]) {
        const asset = response.assets[0];
        if (asset.uri) setImageUri(asset.uri);
      }
    });
  };
  const handleDeleteAccount = async (navigation) => {
    try {
      // 1) token sil
      await AsyncStorage.removeItem("token");

      // 2) Login ekranına yönlendir
      navigation.navigate("Login");

      // 3) Hesap silme sayfasını aç
      Linking.openURL("https://merzifon-indirim.com/Home/DeleteUserPage");
    } catch (e) {
      console.error("Hesap silme hatası:", e);
    }
  };
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await dispatch(GetUserInfo());
    } catch (error) {
      console.error(error);
    }
    setRefreshing(false);
  };

  const handleUpdate = async () => {
    if (!isAuthed) {
      Alert.alert("Uyarı", "Lütfen giriş yapınız.");
      return;
    }
    if (updateState) return; // double-click guard

    // Tarihi API formatına çevir (yyyy-MM-dd)
    const formattedBirthDate = formData.birthDate
      ? formData.birthDate.length > 10
        ? formData.birthDate.split("T")[0]
        : formData.birthDate
      : "";

    const dataToSend = {
      ...formData,
      birthDate: formattedBirthDate,
      imageUri: imageUri, // seçilen resim
    };

    try {
      // ✅ Validation
      await UpdateUserInfoValidations.validate(dataToSend, {
        abortEarly: false,
      });

      setUpdateState(true);
      const result = await UpdateUserInfoRequest(dataToSend);
      Alert.alert("Bilgi", result);
    } catch (error) {
      if (error.name === "ValidationError") {
        // Yup doğrulama hataları
        const messages = error.errors.join("\n");
        Alert.alert("Doğrulama Hatası", messages);
      } else {
        console.error("Güncelleme hatası:", error);
        Alert.alert("Hata", error);
      }
    } finally {
      setUpdateState(false);
    }
  };

  // Token yüklenene kadar basit bir boş ekran (flicker önlemek için)
  if (authToken === undefined) {
    return <View style={{ flex: 1, backgroundColor: "#fff" }} />;
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {imageUri && <Image source={{ uri: imageUri }} style={styles.avatar} />}

      <TouchableOpacity
        style={[
          styles.imageButton,
          !isAuthed && { opacity: 0.5 },
          updateState && { opacity: 0.7 },
        ]}
        onPress={handleImagePick}
        disabled={!isAuthed || updateState}
      >
        <Text style={styles.imageButtonText}>Profil Fotoğrafı Seç</Text>
      </TouchableOpacity>

      {/* Form alanları: token yoksa editable=false */}
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Ad</Text>
        <TextInput
          style={styles.input}
          value={formData.name}
          editable={isAuthed && !updateState}
          onChangeText={(text) => handleInputChange("name", text)}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Soyad</Text>
        <TextInput
          style={styles.input}
          value={formData.surname}
          editable={isAuthed && !updateState}
          onChangeText={(text) => handleInputChange("surname", text)}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={formData.email}
          editable={isAuthed && !updateState}
          onChangeText={(text) => handleInputChange("email", text)}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Telefon</Text>
        <TextInput
          style={styles.input}
          value={formData.phoneNumber}
          editable={isAuthed && !updateState}
          onChangeText={(text) => handleInputChange("phoneNumber", text)}
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Cinsiyet</Text>
        <View
          pointerEvents={!isAuthed || updateState ? "none" : "auto"}
          style={!isAuthed || updateState ? { opacity: 0.6 } : null}
        >
          <GenderDropdown
            selectedValue={formData.gender}
            onValueChange={(val) => handleInputChange("gender", val)}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Doğum Tarihi</Text>
        <TouchableOpacity
          style={[
            styles.dateButton,
            (!isAuthed || updateState) && { opacity: 0.6 },
          ]}
          disabled={!isAuthed || updateState}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={{ color: "black" }}>
            {formData.birthDate
              ? formData.birthDate.split("T")[0]
              : "Tarih Seç"}
          </Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={
              formData.birthDate
                ? new Date(formData.birthDate)
                : new Date("2000-01-01")
            }
            mode="date"
            display="default"
            onChange={handleDateChange}
          />
        )}
      </View>

      {/* BUTONLAR */}
      {isAuthed ? (
        <>
          <TouchableOpacity
            style={[styles.updateButton, updateState && { opacity: 0.6 }]}
            onPress={handleUpdate}
            disabled={updateState}
          >
            <Text style={styles.buttonText}>
              {updateState ? "Güncelleniyor..." : "Bilgilerimi Güncelle"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.updateButton,
              { backgroundColor: "#2196F3", marginTop: 12 },
            ]}
            onPress={() => navigation.navigate("ChangePasswordScreen")}
            disabled={updateState}
          >
            <Text style={styles.buttonText}>Şifre Değiştir</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteAccount(navigation)}
          >
            <Text style={styles.buttonText}>Hesabımı Sil</Text>
          </TouchableOpacity>
        </>
      ) : (
        <TouchableOpacity
          style={[styles.updateButton, { backgroundColor: "#FF5722" }]}
          onPress={() => navigation.navigate("Register")}
        >
          <Text style={styles.buttonText}>Kayıt Ol</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 10,
  },
  imageButton: {
    backgroundColor: "#FF9800",
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
  },
  imageButtonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  inputGroup: {
    width: "100%",
    marginBottom: 10,
  },
  label: {
    color: "black",
    marginBottom: 4,
    fontWeight: "bold",
  },
  input: {
    width: "100%",
    padding: 12,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    backgroundColor: "#fff",
    color: "black",
  },
  dateButton: {
    padding: 12,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    backgroundColor: "#f9f9f9",
  },
  updateButton: {
    backgroundColor: "#4CAF50",
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
    width: "100%",
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  deleteButton: {
    backgroundColor: "#E53935", // kırmızı
    padding: 15,
    borderRadius: 10,
    marginTop: 12, // Şifre Değiştir’in hemen altı
    width: "100%",
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
