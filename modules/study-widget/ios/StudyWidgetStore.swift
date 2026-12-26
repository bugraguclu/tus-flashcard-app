import Foundation

/// The one file the app shares with its widget extension. Compiled into both.
///
/// The app's own files, the collection among them, are unreadable while the phone is locked
/// (`NSFileProtectionComplete`). A widget is drawn on the lock screen, so this file alone, which
/// holds counts and the streak but no card, stays readable after the first unlock since a restart.
enum StudyWidgetStore {
  static let widgetKind = "TusAnkimStudyWidget"
  static let appGroupInfoKey = "TusAnkimAppGroup"

  private static var fileURL: URL? {
    guard let group = Bundle.main.object(forInfoDictionaryKey: appGroupInfoKey) as? String,
          let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) else {
      return nil
    }
    return container.appendingPathComponent("StudyWidget", isDirectory: true)
      .appendingPathComponent("snapshot.json")
  }

  static func read() -> Data? {
    guard let fileURL else { return nil }
    return try? Data(contentsOf: fileURL)
  }

  /// False when the widget already has this snapshot, or the build has no shared container.
  static func write(_ data: Data) throws -> Bool {
    guard let fileURL, read() != data else { return false }
    let protection: [FileAttributeKey: Any] = [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]
    try FileManager.default.createDirectory(
      at: fileURL.deletingLastPathComponent(),
      withIntermediateDirectories: true,
      attributes: protection
    )
    try data.write(to: fileURL, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    return true
  }
}
