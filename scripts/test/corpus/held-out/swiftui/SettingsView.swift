import SwiftUI

struct SettingsView: View {
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var showPlans = false
    @FocusState private var editing: Bool
    let plan: Plan

    var body: some View {
        NavigationStack {
            List {
                Section("Profile") {
                    HStack {
                        AsyncImage(url: plan.owner.photo) { $0.resizable() } placeholder: { ProgressView() }
                            .frame(width: 48, height: 48)
                            .clipShape(.circle)
                        TextField("Name", text: $name)
                            .focused($editing)
                        if editing {
                            Button {
                                name = ""
                            } label: {
                                Image(systemName: "xmark.circle.fill")
                                    .foregroundStyle(.tertiary)
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel(Text("Clear name"))
                        }
                    }
                }

                Section {
                    HStack {
                        VStack(alignment: .leading) {
                            Text(plan.title).font(.headline)
                            Text("Renews \(plan.renewal, format: .dateTime.day().month())")
                                .font(.system(size: 11))
                        }
                        Spacer()
                        Image(systemName: "chevron.right")
                    }
                    .contentShape(Rectangle())
                    .onTapGesture {
                        showPlans = true
                    }
                }

                Button("Sign out", role: .destructive) { AuthStore.shared.signOut() }
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(action: dismiss.callAsFunction) {
                        Image(systemName: "xmark")
                            .font(.system(.body, weight: .semibold))
                            .frame(width: 30, height: 30)
                            .background(.quaternary, in: .circle)
                    }
                }
                ToolbarItem(placement: .primaryAction) {
                    Menu {
                        Button("Export data", systemImage: "square.and.arrow.up") {}
                        Button("Delete account", systemImage: "trash", role: .destructive) {}
                    } label: {
                        Label("More", systemImage: "ellipsis.circle")
                            .labelStyle(.iconOnly)
                    }
                }
            }
            .sheet(isPresented: $showPlans) { PlansSheet() }
        }
    }
}
