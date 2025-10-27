import { firestore } from "@/config/firebase";
import { ResponseType, UserDataType } from "@/types";
import { doc, updateDoc } from "@firebase/firestore";
import { uploadFileToCloudinary } from "./ImageService";

export const UpdateUser = async (
  uid: string,
  updatedData: UserDataType
): Promise<ResponseType> => {
  try {
    if (updatedData?.image && updatedData?.image?.uri) {
      const imageUploadRes = await uploadFileToCloudinary(
        updatedData.image,
        "users"
      );
      if (!imageUploadRes.success) {
        return {
          success: false,
          msg: imageUploadRes?.msg || "File Upload Failed",
        };
      }
      updatedData.image = imageUploadRes.data;
    }
    const userRef = doc(firestore, "users", uid);
    updateDoc(userRef, updatedData)

    return { success: true, msg: "updated successfully" };
  } catch (error: any) {
    console.log("error", error.msg);
    return { success: false, msg: error?.msg };
  }
};
