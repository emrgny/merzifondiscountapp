import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ScrollView,
  Dimensions,
  Modal,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import NavbarStack from "../../../components/StackNavbar/NavbarStack";
import GetAdvertisementByID from "../../../store-data/Services/AdvertisementService/GetAdvetisementByIDServices/GetAdvetisementByIDAction";
import { ADVERTISEMENT_BASE_URL } from "../../../api/Config/AdvertisementConfig";
import AsyncStorage from "@react-native-async-storage/async-storage";
import TakeCouponRequest from "../../../api/Services/CouponRequests/TakeCouponRequest";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
const { width } = Dimensions.get("window");
const imageHeight = width * (16 / 9) * 0.7;

const AdvertisementDetail = ({ route }) => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const { advertisementId } = route.params;
  const advertisement = useSelector((state) => state.GetAdvertisementByID);

  const [activeIndex, setActiveIndex] = useState(0);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [modalIndex, setModalIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    dispatch(GetAdvertisementByID(advertisementId));
  }, [dispatch, advertisementId]);

  if (!advertisement || !advertisement.contents) return null;

  const sortedContents = [...advertisement.contents].sort(
    (a, b) => a.order - b.order
  );
  const imageContents = sortedContents.filter((c) => c.contentType === "Photo");
  const textContents = sortedContents.filter((c) =>
    ["Title", "SubTitle", "Text"].includes(c.contentType)
  );

  const TakeACoupon = async (advId) => {
    if (loading) return; // çift tıklamayı engelle

    const token = await AsyncStorage.getItem("token");
    if (!token) {
      Alert.alert(
        "Giriş gerekli",
        "Kupon almak için giriş yapmanız gerekmektedir.",
        [
          { text: "İptal", style: "cancel" },
          { text: "Giriş Yap", onPress: () => navigation.navigate("Login") },
        ]
      );
      return;
    }

    const userId = await AsyncStorage.getItem("userId");
    if (!userId) {
      Alert.alert(
        "Hata",
        "Kullanıcı bilgisi bulunamadı. Lütfen tekrar giriş yapın."
      );
      return;
    }

    try {
      setLoading(true);
      const response = await TakeCouponRequest({
        AdvertisementsId: advId,
        ClientUserId: userId,
      });
      Alert.alert("Bilgi", String(response));
    } catch (error) {
      console.error("Kupon alma hatası:", error);
      Alert.alert("Hata", "Kupon alınamadı.");
    } finally {
      setLoading(false);
    }
  };
  const renderTextContent = (content, index) => {
    switch (content.contentType) {
      case "Title":
        return (
          <Text key={index} style={styles.title}>
            {content.titleText}
          </Text>
        );
      case "SubTitle":
        return (
          <Text key={index} style={styles.subTitle}>
            {content.subTitleText}
          </Text>
        );
      case "Text":
        return (
          <Text key={index} style={styles.description}>
            {content.text}
          </Text>
        );
      default:
        return null;
    }
  };

  const handleScroll = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const newIndex = Math.round(offsetX / width);
    setActiveIndex(newIndex);
  };

  const openImageModal = (index) => {
    setModalIndex(index);
    setImageModalVisible(true);
  };

  const getItemLayout = (_, index) => ({
    length: width,
    offset: width * index,
    index,
  });

  const dotsCount = Math.min(imageContents.length, 5);

  return (
    <SafeAreaView style={styles.container}>
      <NavbarStack style={{ marginTop: -33 }} />
      <ScrollView style={styles.content}>
        <View style={{ position: "relative" }}>
          <View style={styles.badgeContainer}>
            <Text style={styles.badgeText}>Reklam</Text>
          </View>

          <FlatList
            data={imageContents}
            horizontal
            keyExtractor={(_, index) => index.toString()}
            showsHorizontalScrollIndicator={false}
            pagingEnabled
            onScroll={handleScroll}
            scrollEventThrottle={16}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => openImageModal(index)}
              >
                <Image
                  source={{ uri: ADVERTISEMENT_BASE_URL + item.url }}
                  style={styles.image}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            )}
          />
        </View>

        <View style={styles.dotsContainer}>
          {Array.from({ length: dotsCount }).map((_, i) => {
            const displayIndex =
              imageContents.length > 5
                ? Math.round((activeIndex / imageContents.length) * 5)
                : activeIndex;
            return (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i === displayIndex ? "#4ECDC4" : "#ccc" },
                ]}
              />
            );
          })}
        </View>

        <View style={styles.textContentContainer}>
          {textContents.map((content, index) =>
            renderTextContent(content, index)
          )}
        </View>
      </ScrollView>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.button,
            styles.couponButton,
            loading && {
              backgroundColor: "#ccc",
            },
          ]}
          onPress={() => TakeACoupon(advertisementId)}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading
              ? "İşleniyor..."
              : advertisement.isHasCoupon
              ? "Kupon Al"
              : "Kuponlar Tükendi"}
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={imageModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <FlatList
            data={imageContents}
            horizontal
            pagingEnabled
            initialScrollIndex={modalIndex}
            getItemLayout={getItemLayout}
            keyExtractor={(_, index) => `m-${index}`}
            renderItem={({ item }) => (
              <View
                style={{
                  width,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Image
                  source={{ uri: ADVERTISEMENT_BASE_URL + item.url }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />
              </View>
            )}
          />
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => setImageModalVisible(false)}
          >
            <Text style={styles.closeText}>Kapat</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: Platform.OS === "ios" ? -51 : 0,
  },
  content: {
    flex: 1,
  },
  image: {
    width,
    height: imageHeight,
    borderRadius: 8,
  },
  textContentContainer: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginVertical: 10,
    color: "#333",
  },
  subTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginVertical: 6,
    color: "#666",
  },
  description: {
    fontSize: 16,
    color: "#444",
    marginVertical: 6,
    lineHeight: 22,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#ddd",
  },
  button: {
    flex: 1,
    marginHorizontal: 10,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  couponButton: {
    backgroundColor: "#4ECDC4",
  },
  buttonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 16,
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  badgeContainer: {
    position: "absolute",
    zIndex: 2,
    top: 8,
    left: 8,
    backgroundColor: "rgb(255, 149, 47)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    elevation: 5,
  },
  badgeText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
    letterSpacing: 0.3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalImage: {
    width,
    height: Dimensions.get("window").height * 0.85,
  },
  closeBtn: {
    position: "absolute",
    top: 40,
    right: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  closeText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
});

export default AdvertisementDetail;
