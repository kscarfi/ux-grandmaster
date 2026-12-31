import { useState } from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";
import Toast from "react-native-toast-message";
import { useTranslation } from "react-i18next";
import { deletePhoto, savePhoto, sharePhoto } from "../lib/photos";
import type { Photo } from "../lib/types";

export function PhotoScreen({ photo, onGone }: { photo: Photo; onGone: () => void }) {
  const { t } = useTranslation();
  const [isDeleting, setIsDeleting] = useState(false);

  async function save() {
    try {
      await savePhoto(photo.uri);
      Toast.show({ type: "success", text1: t("photo.saved") });
    } catch (e: any) {
      Toast.show({ type: "error", text1: t("photo.notSaved"), text2: e.message });
    }
  }

  async function share() {
    try {
      await sharePhoto(photo.uri);
    } catch (e: any) {
      Toast.show({ type: "error", text1: t("photo.notShared", { reason: e.message }) });
    }
  }

  const handleRemove = () => {
    Alert.alert(t("photo.removeTitle"), t("photo.removeText"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("remove"), style: "destructive", onPress: () => deletePhoto(photo.id).then(onGone) },
    ]);
  };

  const handleDeleteCopies = async () => {
    setIsDeleting(true);
    await deletePhoto(photo.copyId);
    setIsDeleting(false);
  };

  return (
    <View>
      <Image source={{ uri: photo.uri }} accessibilityLabel={photo.description} />
      <Pressable onPress={save}><Text>{t("save")}</Text></Pressable>
      <Pressable onPress={share}><Text>{t("share")}</Text></Pressable>
      <Pressable onPress={handleRemove}><Text>{t("remove")}</Text></Pressable>
      <Pressable disabled={isDeleting} onPress={handleDeleteCopies}><Text>{t("removeCopies")}</Text></Pressable>
    </View>
  );
}
