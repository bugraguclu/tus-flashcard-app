import SwiftUI
import WidgetKit

struct StudyEntry: TimelineEntry {
  var date: Date
  var labels: StudySnapshot.Labels
  var content: StudySnapshot.Entry
}

struct StudyProvider: TimelineProvider {
  func placeholder(in context: Context) -> StudyEntry {
    entries(of: .sample)[0]
  }

  func getSnapshot(in context: Context, completion: @escaping (StudyEntry) -> Void) {
    let stored = StudySnapshot.stored()
    completion(current(of: stored ?? (context.isPreview ? .sample : .empty)))
  }

  /// Every state is known in advance, day turns included, so iOS never has to wake anything. The
  /// app asks for a new timeline whenever it writes a new snapshot.
  func getTimeline(in context: Context, completion: @escaping (Timeline<StudyEntry>) -> Void) {
    guard let stored = StudySnapshot.stored() else {
      // The phone may simply not have been unlocked yet since it restarted: look again later.
      let retry = Date().addingTimeInterval(30 * 60)
      completion(Timeline(entries: entries(of: .empty), policy: .after(retry)))
      return
    }
    completion(Timeline(entries: entries(of: stored), policy: .never))
  }

  private func entries(of snapshot: StudySnapshot) -> [StudyEntry] {
    snapshot.entries.map {
      StudyEntry(date: Date(timeIntervalSince1970: $0.fromMs / 1000), labels: snapshot.labels, content: $0)
    }
  }

  private func current(of snapshot: StudySnapshot) -> StudyEntry {
    let all = entries(of: snapshot)
    return all.last { $0.date <= Date() } ?? all[0]
  }
}

struct StudyWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: StudyWidgetStore.widgetKind, provider: StudyProvider()) { entry in
      StudyWidgetView(entry: entry)
    }
    .configurationDisplayName(StudySnapshot.text("Bugünün kartları", "Cards for Today"))
    .description(StudySnapshot.text(
      "Bugün kalan kartları ve günlük seriyi gösterir.",
      "Shows the cards left today and your streak."
    ))
    .supportedFamilies([
      .systemSmall, .systemMedium, .accessoryInline, .accessoryCircular, .accessoryRectangular,
    ])
  }
}
