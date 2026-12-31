import SwiftUI

struct PlayerView: View {
    @ObservedObject var player: PlayerModel
    @Environment(\.dismiss) private var dismiss
    @ScaledMetric(relativeTo: .title) private var titleSize = 28
    @State private var showQueue = false

    var body: some View {
        VStack(spacing: 24) {
            HStack {
                Button(action: { dismiss() }) {
                    Image(systemName: "chevron.down")
                        .font(.title3)
                }
                Spacer()
                Text("Now playing")
                    .font(.caption)
                Spacer()
                Button(action: { showQueue.toggle() }) {
                    Image(systemName: "list.bullet")
                }
                .accessibilityLabel("Queue")
            }

            AsyncImage(url: player.artworkURL) { image in
                image.resizable().scaledToFit()
            } placeholder: {
                RoundedRectangle(cornerRadius: 16).fill(.quaternary)
            }
            .onTapGesture { showQueue = true }

            VStack(spacing: 4) {
                Text(player.title)
                    .font(.system(size: titleSize, weight: .bold))
                Text(player.artist)
                    .font(.system(size: 15))
                    .foregroundStyle(.secondary)
            }

            HStack(spacing: 40) {
                Button {
                    player.previous()
                } label: {
                    Image(systemName: "backward.fill")
                        .accessibilityLabel("Previous track")
                }
                Button {
                    if player.isPlaying {
                        player.pause()
                    } else {
                        player.play()
                    }
                } label: {
                    Image(systemName: player.isPlaying ? "pause.circle.fill" : "play.circle.fill")
                        .resizable()
                        .frame(width: 64, height: 64)
                }
                Button("Next track", systemImage: "forward.fill") { player.next() }
                    .labelStyle(.iconOnly)
            }

            HStack {
                Button {
                    player.toggleFavorite()
                } label: {
                    Image(systemName: player.isFavorite ? "heart.fill" : "heart")
                        .frame(width: 24, height: 24)
                }
                Circle()
                    .fill(player.isLive ? .red : .gray)
                    .frame(width: 8, height: 8)
                Text(player.isLive ? "Live" : "Offline")
            }
        }
        .padding()
        .sheet(isPresented: $showQueue) { QueueView(player: player) }
    }
}
