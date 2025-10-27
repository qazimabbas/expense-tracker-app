import Loading from "@/components/Loading";
import ScreenWrapper from "@/components/ScreenWrapper";
import Typo from "@/components/Typo";
import WalletListItem from "@/components/WalletListItem";
import { colors, radius, spacingX, spacingY } from "@/constants/theme";
import { useAuth } from "@/contexts/authContext";
import useFetchData from "@/hooks/useFetchData";
import { WalletType } from "@/types";
import { verticalScale } from "@/utils/styling";
import { orderBy, where } from "@firebase/firestore";
import { useRouter } from "expo-router";
import * as Icons from "phosphor-react-native";
import React from "react";
import { FlatList, StyleSheet, TouchableOpacity, View } from "react-native";
const Wallet = () => {
  const { user } = useAuth();
  const router = useRouter();
  const {
    data: wallets,
    loading,
    error,
  } = useFetchData<WalletType>("wallets", [
    where("uid", "==", user?.uid),
    orderBy("created", "desc"),
  ]);

  const getTotalBalance = () =>
    wallets?.reduce((total, wallet) => total + (wallet?.amount || 0), 0);
  return (
    <ScreenWrapper style={{ backgroundColor: "black" }}>
      <View style={styles.container}>
        <View style={styles.balanceView}>
          <View style={{ alignItems: "center" }}>
            <Typo fontWeight={"500"} size={45} color={colors.white}>
              ${getTotalBalance().toFixed(2)}
            </Typo>
            <Typo size={16} color={colors.neutral300}>
              Total Balance
            </Typo>
          </View>
        </View>

        {/*wallets*/}
        <View style={styles.wallets}>
          {/* Header  */}
          <View style={styles.flexRow}>
            <Typo size={20} fontWeight={"500"}>
              Wallets
            </Typo>
            <TouchableOpacity
              onPress={() => router.push("/(modals)/walletModal")}
            >
              <Icons.PlusCircleIcon
                size={verticalScale(33)}
                color={colors.primary}
                weight="fill"
              />
            </TouchableOpacity>
          </View>
          {loading && <Loading/>}
        <FlatList
          data={wallets}
          renderItem={({ item, index }) => {
            return <WalletListItem item={item} index={index} router={router} />;
          }}
          contentContainerStyle={styles.listStyle}
        />
        </View>
      </View>
    </ScreenWrapper>
  );
};

export default Wallet;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
  },
  balanceView: {
    height: verticalScale(160),
    backgroundColor: colors.black,
    justifyContent: "center",
    alignItems: "center",
  },
  wallets: {
    flex: 1,
    backgroundColor: colors.neutral900,
    paddingTop: spacingX._25,
    padding: spacingX._20,
    borderTopRightRadius: radius._30,
    borderTopLeftRadius: radius._30,
  },
  flexRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacingX._10,
  },
  listStyle: {
    paddingVertical: spacingY._25,
    paddingTop: spacingY._15,
  },
});
