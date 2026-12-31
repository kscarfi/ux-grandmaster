import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMessages } from "../hooks/useMessages";
import type { Message } from "../types";

type Props = { route: { params: { chatId: string; title: string } } };

export default function ChatScreen({ route }: Props) {
  const navigation = useNavigation();
  const { messages, send, deleteMessage, isLoading } = useMessages(route.params.chatId);
  const [draft, setDraft] = useState("");

  const renderItem = useCallback(
    ({ item }: { item: Message }) => (
      <View style={[styles.bubble, item.mine ? styles.mine : styles.theirs]}>
        <Text style={styles.body}>{item.text}</Text>
        <Text style={styles.time}>{item.time}</Text>
        {item.mine && (
          <TouchableOpacity onPress={() => deleteMessage(item.id)} hitSlop={8}>
            <Ionicons name="trash-outline" size={16} color="#fff" />
          </TouchableOpacity>
        )}
      </View>
    ),
    [deleteMessage],
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={({ pressed }) => [styles.back, pressed && { opacity: 0.5 }]}>
          <Ionicons name="chevron-back" size={24} />
        </Pressable>
        <Text style={styles.title}>{route.params.title}</Text>
        <Pressable
          onPress={() => navigation.navigate("ChatInfo", { id: route.params.chatId })}
          accessibilityRole="button"
          accessibilityLabel="Chat details"
        >
          <Ionicons name="information-circle-outline" size={24} />
        </Pressable>
      </View>

      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.flex}>
          {isLoading ? <ActivityIndicator /> : <FlatList data={messages} renderItem={renderItem} keyExtractor={(m) => m.id} inverted />}
        </View>
      </TouchableWithoutFeedback>

      <View style={styles.composer}>
        <TextInput value={draft} onChangeText={setDraft} placeholder="Message" style={styles.input} multiline />
        <TouchableOpacity
          disabled={draft.length < 1}
          onPress={() => {
            send(draft);
            setDraft("");
          }}
          style={styles.send}
        >
          <Text style={styles.sendText}>Send</Text>
        </TouchableOpacity>
      </View>

      <Pressable style={styles.photo} onPress={() => navigation.navigate("Photo")}>
        <Image source={{ uri: "https://cdn.example.com/last.jpg" }} style={styles.thumb} />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", padding: 12 },
  back: { padding: 4 },
  title: { flex: 1, fontSize: 17, fontWeight: "600" },
  bubble: { margin: 8, padding: 10, borderRadius: 16, maxWidth: "80%" },
  mine: { alignSelf: "flex-end", backgroundColor: "#2563eb" },
  theirs: { alignSelf: "flex-start", backgroundColor: "#f3f4f6" },
  body: { fontSize: 16 },
  time: { fontSize: 10, opacity: 0.6 },
  composer: { flexDirection: "row", padding: 8 },
  input: { flex: 1, borderRadius: 20, borderWidth: 1, paddingHorizontal: 12 },
  send: { justifyContent: "center", paddingHorizontal: 16 },
  sendText: { color: "#2563eb", fontWeight: "600" },
  photo: { position: "absolute", right: 16, top: 80 },
  thumb: { width: 48, height: 48, borderRadius: 8 },
});
