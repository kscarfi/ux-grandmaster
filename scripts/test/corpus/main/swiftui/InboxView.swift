import SwiftUI

struct InboxView: View {
    @StateObject private var model = InboxModel()
    @FocusState private var searchFocused: Bool
    @State private var query = ""

    var body: some View {
        NavigationStack {
            List {
                ForEach(model.messages) { message in
                    MessageRow(message: message)
                        .contentShape(Rectangle())
                        .onTapGesture { model.open(message) }
                }
                .onDelete(perform: model.delete)
            }
            .overlay {
                if model.messages.isEmpty {
                    ContentUnavailableView("No messages", systemImage: "tray")
                }
            }
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Menu {
                        Button("Mark all as read") { model.markAllRead() }
                        Button("Archive all", role: .destructive) { model.archiveAll() }
                    } label: {
                        Label("More", systemImage: "ellipsis.circle")
                    }
                }
                ToolbarItem(placement: .topBarLeading) {
                    // Button { compose() } label: { Image(systemName: "pencil") }
                    Button { model.compose() } label: { Image(systemName: "square.and.pencil") }
                }
            }
            .background(
                Color.clear
                    .contentShape(Rectangle())
                    .onTapGesture { searchFocused = false }
            )
        }
    }
}

struct MessageRow: View {
    let message: Message

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Circle().fill(message.isRead ? .clear : .blue).frame(width: 10, height: 10)
            VStack(alignment: .leading) {
                Text(message.sender).font(.headline)
                Text(message.preview)
                    .font(.custom("Avenir Next", fixedSize: 13))
                    .lineLimit(2)
            }
            Spacer()
            HStack(spacing: 4) {
                Image(systemName: "star")
                Text("Star")
            }
            .onTapGesture { message.toggleStar() }
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(.isButton)
            Button {
                message.archive()
            } label: {
                Image(systemName: "archivebox")
                    .frame(width: 20, height: 20)
                    .padding(12)
            }
            .accessibilityLabel(Text("Archive"))
        }
    }
}
