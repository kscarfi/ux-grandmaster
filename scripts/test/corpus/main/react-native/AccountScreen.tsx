import { useState } from "react";
import { Alert, Pressable, ScrollView, Switch, Text, View, type PressableProps } from "react-native";
import { ChevronRight, LogOut } from "lucide-react-native";
import { useAccount } from "@/lib/account";

function Row({ label, value, ...rest }: { label: string; value?: string } & PressableProps) {
  return (
    <Pressable className="flex-row items-center justify-between py-4" {...rest}>
      <Text className="text-base">{label}</Text>
      <View className="flex-row items-center gap-2">
        {value ? <Text className="text-gray-500">{value}</Text> : null}
        <ChevronRight size={18} />
      </View>
    </Pressable>
  );
}

export function AccountScreen() {
  const { account, signOut, deleteAccount } = useAccount();
  const [push, setPush] = useState(true);

  const confirmDelete = () =>
    Alert.alert("Delete account", "This removes your data for good.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteAccount() },
    ]);

  return (
    <ScrollView className="flex-1 bg-white px-4">
      <Row label="Email" value={account.email} />
      <Row label="Plan" value={account.plan} />
      <View className="flex-row items-center justify-between py-4">
        <Text>Push notifications</Text>
        <Switch value={push} onValueChange={setPush} />
      </View>
      <Pressable onPress={signOut}>
        <LogOut size={20} color="#111" />
      </Pressable>
      <Pressable onPress={confirmDelete} className="py-4">
        <Text className="text-red-600">Delete account</Text>
      </Pressable>
    </ScrollView>
  );
}
