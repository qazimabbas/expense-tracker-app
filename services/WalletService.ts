import { firestore } from "@/config/firebase";
import { ResponseType, WalletType } from "@/types";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { uploadFileToCloudinary } from "./ImageService";

export const CreateOrUpdateWallet = async (
  walletData: Partial<WalletType> //understand what Partial<WalletType> means
): Promise<ResponseType> => {
  try {
    let walletToSave = { ...walletData };
    if (walletData?.image) {
      const imageUploadRes = await uploadFileToCloudinary(
        walletData.image,
        "wallets"
      );
      if (!imageUploadRes.success) {
        return {
          success: false,
          msg: imageUploadRes?.msg || "File Upload Failed",
        };
      }
      walletToSave.image = imageUploadRes.data;
    }
    if (!walletData.id) {
      walletToSave.amount = 0;
      walletToSave.created = new Date();
      walletToSave.totalExpenses = 0;
      walletToSave.totalIncome = 0;
    }
    const walletRef = walletData?.id
      ? doc(firestore, "wallets", walletData.id)
      : doc(collection(firestore, "wallets")); // understand what without the doc
    await setDoc(walletRef, walletToSave, { merge: true }); //merge is used to update the wallet with the new data, if the wallet already exists, it will update the wallet with the new data, understand
    return { success: true, data: { ...walletToSave, id: walletRef.id } }; //understand what the doc returns that walletRef has id now
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};

export const deleteWallet = async (walletId: string): Promise<ResponseType> => {
  try {
    const walletRef = doc(firestore, "wallets", walletId);
    await deleteDoc(walletRef);
    await deleteAllTransactionsForWallet(walletId);
    return { success: true, msg: "Wallet deleted successfully" };
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};

const deleteAllTransactionsForWallet = async (
  walletId: string
): Promise<ResponseType> => {
  try {
    let hasMoreTransaction = true;
    while (hasMoreTransaction) {
      const transactionsQuery = query(
        collection(firestore, "transactions"),
        where("walletId", "==", walletId)
      );
      const transactionsSnapshot = await getDocs(transactionsQuery);
      if (transactionsSnapshot.size === 0) {
        hasMoreTransaction = false;
        break;
      }
      const batch = writeBatch(firestore);
      transactionsSnapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
      return { success: true, msg: "All transactions deleted successfully" };
    }
    return {success: true}
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};
