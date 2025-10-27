import BackButton from "@/components/BackButton";
import Button from "@/components/Button";
import Header from "@/components/Header";
import Input from "@/components/Input";
import ModalWrapper from "@/components/ModalWrapper";
import Typo from "@/components/Typo";
import { auth } from "@/config/firebase";
import { colors, spacingX, spacingY } from "@/constants/theme";
import { useAuth } from "@/contexts/authContext";
import getProfileImage from "@/services/ImageService";
import { UpdateUser } from "@/services/UserService";
import { UserDataType } from "@/types";
import { scale, verticalScale } from "@/utils/styling";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import * as Icons from "phosphor-react-native";
import React, { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

const profileModal = () => {
  const { user, updateUserData } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [userData, setUserData] = useState<UserDataType>({
    name: "",
    image: null,
  });
  useEffect(
    () =>
      setUserData({
        name: user?.name || "",
        image: user?.image || null,
      }),
    [auth]
  );
  const onSubmit = async () => {
    if (!userData.name.trim()) {
      Alert.alert("User", "Please fill all the fields");
      return;
    }
    setIsLoading(true);
    let res = await UpdateUser(user?.uid as string, userData);
    setIsLoading(false);
    if (res.success) {
      //user updated
      updateUserData(user?.uid as string);
      router.back();
    } else {
      Alert.alert("User", res.msg);
    }
  };
  const onImagePick = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });

    if (!result.canceled) {
      setUserData({ ...userData, image: result.assets[0] });
    }
  };
  return (
    <ModalWrapper>
      <View style={styles.container}>
        <Header
          title="Update Profile"
          leftIcon={<BackButton />}
          style={{ marginBottom: spacingY._10 }}
        />

        <ScrollView style={styles.form}>
          <View style={styles.avatarContainer}>
            <Image
              source={getProfileImage(userData?.image)}
              contentFit="cover"
              transition={100}
              style={styles.avatar}
            />

            <TouchableOpacity onPress={onImagePick} style={styles.editIcon}>
              {
                <Icons.PencilIcon
                  size={verticalScale(20)}
                  color={colors.neutral800}
                />
              }
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>Name</Typo>
            <Input
              placeholder="Name"
              value={userData?.name}
              onChangeText={(value) => {
                setUserData({ ...userData, name: value });
              }}
            />
          </View>
        </ScrollView>
      </View>
      <View style={styles.footer}>
        <Button onPress={onSubmit} style={{ flex: 1 }} loading={isLoading}>
          <Typo color={colors.black} fontWeight={700}>
            Update
          </Typo>
        </Button>
      </View>
    </ModalWrapper>
  );
};

export default profileModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: spacingX._20,
  },
  form: {
    gap: spacingY._30,
    marginTop: spacingY._15,
  },
  avatarContainer: {
    position: "relative",
    alignSelf: "center",
  },
  avatar: {
    alignSelf: "center",
    backgroundColor: colors.neutral300,
    height: verticalScale(135),
    width: verticalScale(135),
    borderRadius: 200,
  },
  editIcon: {
    position: "absolute",
    bottom: spacingY._5,
    right: spacingY._7,
    borderRadius: 100,
    backgroundColor: colors.neutral100,
    shadowOffset: { width: 0, height: 0 },
    shadowColor: colors.black,
    elevation: 4,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    padding: spacingY._7,
  },
  inputContainer: {
    gap: spacingY._10,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacingX._20,
    gap: scale(12),
    borderTopWidth: 1,
    borderTopColor: colors.neutral700,
    marginBottom: spacingY._5,
    paddingTop: spacingY._15,
  },
});
