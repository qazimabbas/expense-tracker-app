import BackButton from "@/components/BackButton";
import Button from "@/components/Button";
import Header from "@/components/Header";
import ImageUpload from "@/components/ImageUpload";
import Input from "@/components/Input";
import ModalWrapper from "@/components/ModalWrapper";
import Typo from "@/components/Typo";
import { colors, spacingX, spacingY } from "@/constants/theme";
import { useAuth } from "@/contexts/authContext";
import { CreateOrUpdateWallet, deleteWallet } from "@/services/WalletService";
import { WalletType } from "@/types";
import { scale, verticalScale } from "@/utils/styling";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Icons from "phosphor-react-native";
import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

const walletModal = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [wallet, setWallet] = useState<WalletType>({
    name: "",
    image: null,
  });

  const oldWallet: { id: string; name: string; image: string } =
    useLocalSearchParams();

  useEffect(() => {
    if (oldWallet?.id) {
      setWallet({
        name: oldWallet?.name,
        image: oldWallet?.image,
      });
    }
  }, []);

  const onSubmit = async () => {
    const { name, image } = wallet;
    if (!name?.trim() || !image) {
      Alert.alert("Wallet", "Please fill all the fields");
      return;
    }
    const data: WalletType = {
      name,
      image,
      uid: user?.uid,
    };
    //include wallet id if updating: todo
    if (oldWallet?.id) data.id = oldWallet?.id;
    setIsLoading(true);
    let res = await CreateOrUpdateWallet(data);
    setIsLoading(false);
    if (res.success) {
      router.back();
    } else {
      Alert.alert("Wallet", res.msg);
    }
  };

  const onDeleteWallet = async () =>{
    if(!oldWallet?.id) return;
    setIsLoading(true);
    let res = await deleteWallet(oldWallet?.id);
    setIsLoading(false);
    if(res.success){
      router.back();
    }else{
      Alert.alert('Wallet', res.msg);
    }
  }
  const showAlert = () =>{
    Alert.alert('Confirm','Are you sure you want to delete this wallet? \nAll the transactions related to this wallet will also be deleted.',[
      {
        text: 'Cancel',
        onPress: () => console.log('Cancel Delete'),
        style: 'cancel',
      },
      {
        text: 'Delete',
        onPress: () => onDeleteWallet(),
        style: 'destructive',
      }
    ])
  }
  return (
    <ModalWrapper>
      <View style={styles.container}>
        <Header
          title={oldWallet.id ? "Update Wallet" : "New Wallet"}
          leftIcon={<BackButton />}
          style={{ marginBottom: spacingY._10 }}
        />

        <ScrollView contentContainerStyle={styles.form}>
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>Wallet Name</Typo>
            <Input
              placeholder="Salary"
              value={wallet?.name}
              onChangeText={(value) => {
                setWallet({ ...wallet, name: value });
              }}
            />
          </View>
          <View style={styles.inputContainer}>
            <Typo color={colors.neutral200}>Wallet Icon</Typo>
            <ImageUpload
              file={wallet?.image}
              placeholder="Upload Image"
              onSelect={(file) => setWallet({ ...wallet, image: file })}
              onClear={() => {
                setWallet({ ...wallet, image: null });
              }}
            />
          </View>
        </ScrollView>
      </View>
      <View style={styles.footer}>
        {
          (oldWallet?.id  && !isLoading)&& (
            <Button style={{
              paddingHorizontal: spacingX._15,
              backgroundColor: colors.rose,
            }} onPress={showAlert}>
            <Icons.TrashIcon
              color={colors.white}
              size={verticalScale(24)}
              weight="bold"
            />
        </Button>
          )
        }
        <Button onPress={onSubmit} style={{ flex: 1 }} loading={isLoading}>
          <Typo color={colors.black} fontWeight={700}>
            {oldWallet?.id ? "Update Wallet" : "Add Wallet"}
          </Typo>
        </Button>
      </View>
    </ModalWrapper>
  );
};

export default walletModal;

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
