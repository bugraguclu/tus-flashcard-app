import ActivityKit
import Foundation

/// The Kronometre's Live Activity. Compiled into the app and into the widget extension (the config
/// plugin copies this file there): ActivityKit matches the two by the type's name and its coding.
struct StudyActivityAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var onBreak: Bool
    var title: String
    var status: String
    var timerStart: Date
    var detail: String?
    var end: Date?
    var endLabel: String
    var dueLabel: String
    var stale: Date
    var staleLabel: String
    var spoken: String
  }

  /// The stopwatch this activity belongs to, from Start to Finish.
  var sessionKey: String
}
