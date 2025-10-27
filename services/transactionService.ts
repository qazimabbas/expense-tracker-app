import { firestore } from "@/config/firebase";
import { colors } from "@/constants/theme";
import { ResponseType, TransactionType, WalletType } from "@/types";
import { getLast12Months, getLast7Days, getYearRange } from "@/utils/common";
import { scale } from "@/utils/styling";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "@firebase/firestore";
import { uploadFileToCloudinary } from "./ImageService";
import { CreateOrUpdateWallet } from "./WalletService";

export const createOrUpdateTransaction = async (
  transactionData: Partial<TransactionType>
): Promise<ResponseType> => {
  try {
    const { id, type, walletId, amount, image } = transactionData;
    if (!type || !walletId || !amount || amount <= 0) {
      return { success: false, msg: "Please provide all required fields." };
    }
    if (id) {
      const oldTransactionSnapshot = await getDoc(
        doc(firestore, "transactions", id)
      );
      if (!oldTransactionSnapshot.exists()) {
        return { success: false, msg: "Transaction not found." };
      }
      const oldTransaction = oldTransactionSnapshot.data() as TransactionType;
      if (
        oldTransaction.type !== type ||
        oldTransaction.amount !== amount ||
        oldTransaction.walletId !== walletId
      ) {
        const res = await revertWalletForOldTransaction(
          oldTransaction,
          Number(amount),
          type,
          walletId
        );
        if (!res.success) return res;
      }
    } else {
      const res = await updateWalletForNewTransaction(
        walletId!,
        Number(amount!),
        type
      );
      if (!res.success) return res;
    }
    if (image) {
      const imageUploadRes = await uploadFileToCloudinary(image, "wallets");
      if (!imageUploadRes.success) {
        return {
          success: false,
          msg: imageUploadRes?.msg || "File Upload Failed",
        };
      }
      transactionData.image = imageUploadRes.data;
    }

    const transactionRef = id
      ? doc(firestore, "transactions", id)
      : doc(collection(firestore, "transactions"));

    await setDoc(transactionRef, transactionData, { merge: true });

    return {
      success: true,
      data: { ...transactionData, id: transactionRef.id },
    };
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};

const updateWalletForNewTransaction = async (
  walletId: string,
  amount: number,
  type: string
): Promise<ResponseType> => {
  try {
    const walletRef = doc(firestore, "wallets", walletId);
    const walletSnapshot = await getDoc(walletRef);
    if (!walletSnapshot.exists()) {
      return { success: false, msg: "Wallet not found." };
    }
    const walletData = walletSnapshot.data() as WalletType;

    if (type == "expense" && walletData.amount! - amount < 0) {
      return { success: false, msg: "Insufficient funds." };
    }

    const updateType = type === "income" ? "totalIncome" : "totalExpenses";
    const updatedWalletAmount =
      type == "income"
        ? Number(walletData.amount) + amount
        : Number(walletData.amount) - amount;
    const updatedTotals =
      type == "income"
        ? Number(walletData.totalIncome) + amount
        : Number(walletData.totalExpenses) + amount;

    await updateDoc(walletRef, {
      amount: updatedWalletAmount,
      [updateType]: updatedTotals,
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};

const revertWalletForOldTransaction = async (
  oldTransaction: TransactionType,
  newTransactionAmount: number,
  newTransactionType: string,
  newTransactionWalletId: string
): Promise<ResponseType> => {
  try {
    const oldWalletSnapshot = await getDoc(
      doc(firestore, "wallets", oldTransaction.walletId)
    );
    if (!oldWalletSnapshot.exists()) {
      return { success: false, msg: "old Wallet not found." };
    }
    const oldWalletData = oldWalletSnapshot.data() as WalletType;

    let newWalletSnapshot = await getDoc(
      doc(firestore, "wallets", newTransactionWalletId)
    );
    if (!newWalletSnapshot.exists()) {
      return { success: false, msg: "new Wallet not found." };
    }
    let newWalletData = newWalletSnapshot.data() as WalletType;

    const revertType =
      oldTransaction.type === "income" ? "totalIncome" : "totalExpenses";

    const revertIncomeExpenses: number =
      oldTransaction.type == "income"
        ? -Number(oldTransaction.amount)
        : Number(oldTransaction.amount);

    const revertedWalletAmount =
      Number(oldWalletData.amount) + revertIncomeExpenses; // wallet amount, after the transaction is removed

    const revertedIncomeExpenseAmount =
      Number(oldWalletData[revertType]) - Number(oldTransaction.amount);

    if ((newTransactionType = "expense")) {
      // if user tries to convert income to expense on the same wallet
      // or if the user tries to increase the expense amount and don't have enough baalance
      if (
        oldTransaction.walletId == newWalletData.id &&
        revertedWalletAmount <= newTransactionAmount
      ) {
        return {
          success: false,
          msg: "The selected wallet has insufficient funds.",
        };
      }

      //if user tries to add expense from a new wallet but the wallet don't have enought balance
      if (newWalletData?.amount! < newTransactionAmount) {
        return {
          success: false,
          msg: "The selected wallet has insufficient funds.",
        };
      }
    }

    await CreateOrUpdateWallet({
      id: oldTransaction.walletId,
      amount: revertedWalletAmount,
      [revertType]: revertedIncomeExpenseAmount,
    });

    ///////////////////////////////////////////////////

    // refetch the newWallet because we may have just updated it incase the wallet wasn't changed  by the user
    newWalletSnapshot = await getDoc(
      doc(firestore, "wallets", newTransactionWalletId)
    );
    if (!newWalletSnapshot.exists()) {
      return { success: false, msg: "new Wallet not found." };
    }
    newWalletData = newWalletSnapshot.data() as WalletType;

    const updateType =
      newTransactionType === "income" ? "totalIncome" : "totalExpenses";

    const updatedTransactionAmount: number =
      newTransactionType === "income"
        ? Number(newTransactionAmount)
        : -Number(newTransactionAmount);

    const newWalletAmount: number =
      Number(newWalletData.amount) + updatedTransactionAmount;

    const newIncomeExpenseAmount =
      Number(newWalletData[updateType]) + Number(newTransactionAmount);

    await CreateOrUpdateWallet({
      id: newTransactionWalletId,
      amount: newWalletAmount,
      [updateType]: newIncomeExpenseAmount,
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};

export const deleteTransaction = async (
  transactionId: string,
  walletId: string
): Promise<ResponseType> => {
  try {
    const transactionRef = doc(firestore, "transactions", transactionId);
    const transactionSnapshot = await getDoc(transactionRef);

    if (!transactionSnapshot.exists()) {
      return { success: false, msg: "Transaction not found." };
    }

    const transactionData = transactionSnapshot.data() as TransactionType;

    const walletRef = doc(firestore, "wallets", walletId);
    const walletSnapshot = await getDoc(walletRef);

    if (!walletSnapshot.exists()) {
      return { success: false, msg: "Wallet not found." };
    }

    const walletData = walletSnapshot.data() as WalletType;

    const updateType =
      transactionData.type === "income" ? "totalIncome" : "totalExpenses";

    const updatedWalletAmount =
      transactionData.type === "income"
        ? Number(walletData.amount) - Number(transactionData.amount)
        : Number(walletData.amount) + Number(transactionData.amount);

    const updatedTotals =
      transactionData.type === "income"
        ? Number(walletData.totalIncome) - Number(transactionData.amount)
        : Number(walletData.totalExpenses) - Number(transactionData.amount);

    if (transactionData.type == "income" && updatedWalletAmount < 0) {
      return { success: false, msg: "you can not delete this transaction" };
    }

    await CreateOrUpdateWallet({
      id: walletId,
      amount: updatedWalletAmount,
      [updateType]: updatedTotals,
    });

    await deleteDoc(transactionRef);

    return { success: true };
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};

export const fetchWeeklyStats = async (uid: string): Promise<ResponseType> => {
  try {
    const db = firestore;
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);

    const transactionQuery = query(
      collection(db, "transactions"),
      where("date", ">=", Timestamp.fromDate(sevenDaysAgo)),
      where("date", "<=", Timestamp.fromDate(today)),
      orderBy("date", "desc"),
      where("uid", "==", uid)
    );
    const querySnapshot = await getDocs(transactionQuery);
    const weeklyData = getLast7Days();
    const transactions: TransactionType[] = [];

    //maping each transaction in a day
    querySnapshot.forEach((doc) => {
      const transaction = doc.data() as TransactionType;
      transaction.id = doc.id;
      transactions.push(transaction);
      const transactionDate = (transaction.date as Timestamp)
        .toDate()
        .toISOString()
        .split("T")[0]; //specific date
      const dayData = weeklyData.find((day) => day.date === transactionDate);
      if (dayData) {
        if (transaction.type === "income") {
          dayData.income += transaction.amount;
        } else if (transaction.type == "expense") {
          dayData.expense += transaction.amount;
        }
      }
    });

    const stats = weeklyData.flatMap((day) => [
      {
        value: day.income,
        label: day.day,
        spacing: scale(4),
        labelWidth: scale(30),
        frontColor: colors.primary,
      },
      {
        value: day.expense,
        frontColor: colors.rose,
      },
    ]);

    return {
      success: true,
      data: {
        stats,
        transactions,
      },
    };
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};
export const fetchMonthlyStats = async (uid: string): Promise<ResponseType> => {
  try {
    const db = firestore;
    const today = new Date();
    const twelveMonthsAgo = new Date(today);
    twelveMonthsAgo.setMonth(today.getMonth() - 12);

    const transactionQuery = query(
      collection(db, "transactions"),
      where("date", ">=", Timestamp.fromDate(twelveMonthsAgo)),
      where("date", "<=", Timestamp.fromDate(today)),
      orderBy("date", "desc"),
      where("uid", "==", uid)
    );
    const querySnapshot = await getDocs(transactionQuery);
    const monthlyData = getLast12Months();
    const transactions: TransactionType[] = [];

    //maping each transaction in a day
    querySnapshot.forEach((doc) => {
      const transaction = doc.data() as TransactionType;
      transaction.id = doc.id;
      transactions.push(transaction);
      const transactionDate = (transaction.date as Timestamp).toDate();
      const monthName = transactionDate.toLocaleString('default', { month: 'short' });
      const shortYear = transactionDate.getFullYear().toString().slice(-2);
      const formattedMonthYear = `${monthName} ${shortYear}`;

      const monthData = monthlyData.find((month) => month.month === formattedMonthYear);
      if (monthData) {
        if (transaction.type === "income") {
          monthData.income += transaction.amount;
        } else if (transaction.type == "expense") {
          monthData.expense += transaction.amount;
        }
      }
    });

    const stats = monthlyData.flatMap((month) => [
      {
        value: month.income,
        label: month.month,
        spacing: scale(4),
        labelWidth: scale(36),
        frontColor: colors.primary,
      },
      {
        value: month.expense,
        frontColor: colors.rose,
      },
    ]);

    return {
      success: true,
      data: {
        stats,
        transactions,
      },
    };
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};
export const fetchYearlyStats = async (uid: string): Promise<ResponseType> => {
  try {
    const db = firestore;
    

    const transactionQuery = query(
      collection(db, "transactions"),
      orderBy("date", "desc"),
      where("uid", "==", uid)
    );
    const querySnapshot = await getDocs(transactionQuery);
    // const monthlyData = getLast12Months();
    const transactions: TransactionType[] = [];

    const firstTransaction = querySnapshot.docs.reduce((earliest,doc)=>{
      const transactionDate = doc.data().date.toDate();
      return transactionDate < earliest ? transactionDate : earliest;
  },new Date())

  const firstYear = firstTransaction.getFullYear();
  const currentYear = new Date().getFullYear();
  const yearlyData = getYearRange(firstYear, currentYear);



    //maping each transaction in a day
    querySnapshot.forEach((doc) => {
      const transaction = doc.data() as TransactionType;
      transaction.id = doc.id;
      transactions.push(transaction);
      const transactionYear = (transaction.date as Timestamp).toDate().getFullYear();
     

      const yearData = yearlyData.find((year:any) => year.year === transactionYear.toString());
      if (yearData) {
        if (transaction.type === "income") {
          yearData.income += transaction.amount;
        } else if (transaction.type == "expense") {
          yearData.expense += transaction.amount;
        }
      }
    });

    const stats = yearlyData.flatMap((year:any) => [
      {
        value: year.income,
        label: year.year,
        spacing: scale(4),
        labelWidth: scale(36),
        frontColor: colors.primary,
      },
      {
        value: year.expense,
        frontColor: colors.rose,
      },
    ]);

    return {
      success: true,
      data: {
        stats,
        transactions,
      },
    };
  } catch (error: any) {
    return { success: false, msg: error.message };
  }
};
