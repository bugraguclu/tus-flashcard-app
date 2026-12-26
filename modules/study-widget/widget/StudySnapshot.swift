import Foundation

/// The snapshot written by the app (lib/studyWidgetSnapshot.ts). Its words are already in the
/// language chosen in the app; the ones below are only for a widget added before the first launch.
struct StudySnapshot: Decodable {
  struct Labels: Decodable {
    var today: String
    var new: String
    var learning: String
    var review: String
    var cards: String
  }

  struct Counts: Decodable {
    var new: Int
    var learning: Int
    var review: Int
    var total: Int
  }

  struct Entry: Decodable {
    var fromMs: Double
    var counts: Counts?
    var message: String
    var streak: String?
    var inline: String
    var spoken: String
  }

  static let supportedVersion = 1

  var version: Int
  var labels: Labels
  var entries: [Entry]

  /// What the app last wrote; nil before the first launch, or while the phone has not been
  /// unlocked since it restarted.
  static func stored() -> StudySnapshot? {
    guard let data = StudyWidgetStore.read(),
          let snapshot = try? JSONDecoder().decode(StudySnapshot.self, from: data),
          snapshot.version == supportedVersion,
          !snapshot.entries.isEmpty else { return nil }
    return snapshot
  }

  static func text(_ turkish: String, _ english: String) -> String {
    Locale.preferredLanguages.first?.hasPrefix("tr") == true ? turkish : english
  }

  private static var fallbackLabels: Labels {
    Labels(
      today: text("Bugün", "Today"),
      new: text("Yeni", "New"),
      learning: text("Öğrenme", "Learning"),
      review: text("Tekrar", "Review"),
      cards: text("kart", "cards")
    )
  }

  /// Without a snapshot: no numbers, only the way in.
  static var empty: StudySnapshot {
    let message = text("Bugünün kartları için aç", "Open for today’s cards")
    return StudySnapshot(version: supportedVersion, labels: fallbackLabels, entries: [
      Entry(fromMs: 0, counts: nil, message: message, streak: nil, inline: message, spoken: message),
    ])
  }

  /// The widget gallery's picture of the widget, shown when there is nothing real to show yet.
  static var sample: StudySnapshot {
    StudySnapshot(version: supportedVersion, labels: fallbackLabels, entries: [
      Entry(
        fromMs: 0,
        counts: Counts(new: 20, learning: 4, review: 36, total: 60),
        message: text("kart kaldı", "cards left"),
        streak: text("7 günlük seri", "7-day streak"),
        inline: text("Bugün 60 kart", "60 cards today"),
        spoken: text("Örnek: bugün 60 kart kaldı", "Example: 60 cards left today")
      ),
    ])
  }
}
