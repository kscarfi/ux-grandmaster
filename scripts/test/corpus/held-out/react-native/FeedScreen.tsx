import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";

type Post = { id: string; author: string; avatar: string; body: string; liked: boolean };

function PostCard({ post, onLike }: { post: Post; onLike: (id: string) => void }) {
  const navigation = useNavigation<any>();
  return (
    <Pressable style={styles.card} onPress={() => navigation.navigate("Post", { id: post.id })}>
      <Image source={{ uri: post.avatar }} style={styles.avatar} />
      <View style={{ flex: 1 }}>
        <Text style={styles.author}>{post.author}</Text>
        <Text>{post.body}</Text>
      </View>
      <TouchableOpacity onPress={() => onLike(post.id)} hitSlop={12}>
        <Ionicons name={post.liked ? "heart" : "heart-outline"} size={20} color="#e11d48" />
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="More options" onPress={() => {}}>
        <Ionicons name="ellipsis-horizontal" size={20} />
      </TouchableOpacity>
    </Pressable>
  );
}

export default function FeedScreen() {
  const [selected, setSelected] = useState<string | null>(null);
  const { data, isLoading, isError, fetchNextPage, refetch } = useInfiniteQuery({
    queryKey: ["feed"],
    queryFn: ({ pageParam = 0 }) => fetch(`https://api.example.com/feed?page=${pageParam}`).then((r) => r.json()),
    getNextPageParam: (last) => last.next,
    initialPageParam: 0,
  });
  const onLike = useCallback((id: string) => setSelected(id), []);

  if (isLoading) return <ActivityIndicator style={{ marginTop: 80 }} />;
  if (isError)
    return (
      <View style={styles.center}>
        <Text>We could not load the feed.</Text>
        <Pressable onPress={() => refetch()}><Text>Try again</Text></Pressable>
      </View>
    );

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={data?.pages.flatMap((p) => p.posts)}
        keyExtractor={(p: Post) => p.id}
        renderItem={({ item }) => <PostCard post={item} onLike={onLike} />}
        onEndReached={() => fetchNextPage()}
        ListEmptyComponent={<Text>No posts yet. Follow someone to see their posts here.</Text>}
      />
      <Pressable style={styles.fab} onPress={() => setSelected("new")}>
        <Ionicons name="add" size={28} color="white" />
      </Pressable>
      <Text style={styles.version}>v2.4.1 {selected}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", gap: 12, padding: 16 },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  author: { fontWeight: "600", fontSize: 15 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  fab: { position: "absolute", right: 20, bottom: 32, width: 56, height: 56, borderRadius: 28 },
  version: { fontSize: 10, textAlign: "center" },
});
