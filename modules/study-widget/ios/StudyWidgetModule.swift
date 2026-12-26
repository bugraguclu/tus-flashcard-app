import ActivityKit
import ExpoModulesCore
import WidgetKit

private let lastStartedPhaseDefaultsKey = "TusAnkimLastStartedActivityPhase"

internal struct StudyActivityContentRecord: Record {
  @Field var onBreak: Bool = false
  @Field var title: String = ""
  @Field var status: String = ""
  @Field var timerStartMs: Double = 0
  @Field var detail: String?
  @Field var endMs: Double?
  @Field var endLabel: String = ""
  @Field var dueLabel: String = ""
  @Field var staleMs: Double = 0
  @Field var staleLabel: String = ""
  @Field var spoken: String = ""

  var state: StudyActivityAttributes.ContentState {
    StudyActivityAttributes.ContentState(
      onBreak: onBreak,
      title: title,
      status: status,
      timerStart: Date(timeIntervalSince1970: timerStartMs / 1000),
      detail: detail,
      end: endMs.map { Date(timeIntervalSince1970: $0 / 1000) },
      endLabel: endLabel,
      dueLabel: dueLabel,
      stale: Date(timeIntervalSince1970: staleMs / 1000),
      staleLabel: staleLabel,
      spoken: spoken
    )
  }

  var content: ActivityContent<StudyActivityAttributes.ContentState> {
    ActivityContent(state: state, staleDate: state.stale)
  }
}

public final class StudyWidgetModule: Module {
  /// Activities that still take updates.
  private var live: [Activity<StudyActivityAttributes>] {
    Activity<StudyActivityAttributes>.activities.filter {
      $0.activityState == .active || $0.activityState == .stale
    }
  }

  /// Ended by iOS after eight hours; the card can stay on the lock screen for four more.
  private var ended: [Activity<StudyActivityAttributes>] {
    Activity<StudyActivityAttributes>.activities.filter { $0.activityState == .ended }
  }

  public func definition() -> ModuleDefinition {
    Name("StudyWidget")

    AsyncFunction("publishSnapshotAsync") { (json: String) -> Bool in
      let written = try StudyWidgetStore.write(Data(json.utf8))
      if written {
        WidgetCenter.shared.reloadTimelines(ofKind: StudyWidgetStore.widgetKind)
      }
      return written
    }

    AsyncFunction("activityStateAsync") { () -> [String: Any?] in
      [
        "enabled": ActivityAuthorizationInfo().areActivitiesEnabled,
        "live": self.live.map { ["id": $0.id, "sessionKey": $0.attributes.sessionKey] },
        "ended": self.ended.map { ["id": $0.id, "sessionKey": $0.attributes.sessionKey] },
        "lastStartedPhaseKey": UserDefaults.standard.string(forKey: lastStartedPhaseDefaultsKey),
      ]
    }

    // No push type: the activity is only ever changed by the app on this phone.
    AsyncFunction("startActivityAsync") {
      (sessionKey: String, phaseKey: String, record: StudyActivityContentRecord) -> String in
      let activity = try Activity.request(
        attributes: StudyActivityAttributes(sessionKey: sessionKey),
        content: record.content,
        pushType: nil
      )
      UserDefaults.standard.set(phaseKey, forKey: lastStartedPhaseDefaultsKey)
      return activity.id
    }

    AsyncFunction("updateActivityAsync") { (id: String, record: StudyActivityContentRecord) async in
      guard let activity = self.live.first(where: { $0.id == id }),
            activity.content.state != record.state else { return }
      await activity.update(record.content)
    }

    AsyncFunction("endActivityAsync") { (id: String) async in
      guard let activity = (self.live + self.ended).first(where: { $0.id == id }) else { return }
      await activity.end(nil, dismissalPolicy: .immediate)
    }
  }
}
