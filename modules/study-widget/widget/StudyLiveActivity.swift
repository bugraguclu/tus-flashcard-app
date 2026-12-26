import ActivityKit
import SwiftUI
import WidgetKit

/// The Kronometre on the lock screen and in the Dynamic Island. The running time is the system's
/// own timer text; the app only sends a new state when the learner changes something.
struct StudyLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: StudyActivityAttributes.self) { context in
      StudyActivityBanner(state: context.state, isStale: context.isStale)
        .padding(16)
        .widgetURL(WidgetLink.stopwatch)
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          StudyActivityTitle(state: context.state)
            .padding(.leading, 4)
        }
        DynamicIslandExpandedRegion(.trailing) {
          StudyActivityTimer(state: context.state)
            .font(.title2.weight(.medium))
            .frame(maxWidth: 110, alignment: .trailing)
            .padding(.trailing, 4)
        }
        DynamicIslandExpandedRegion(.bottom) {
          StudyActivityNote(state: context.state, isStale: context.isStale)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 4)
        }
      } compactLeading: {
        StudyActivitySymbol(state: context.state)
      } compactTrailing: {
        StudyActivityTimer(state: context.state)
          .font(.caption.weight(.semibold))
          .minimumScaleFactor(0.7)
          .frame(maxWidth: 54)
      } minimal: {
        StudyActivitySymbol(state: context.state)
      }
      .widgetURL(WidgetLink.stopwatch)
      .keylineTint(context.state.tint)
    }
  }
}

extension StudyActivityAttributes.ContentState {
  /// Study in the app's teal, a break in the orange the Kronometre gives it.
  var tint: Color { onBreak ? Palette.learning : Palette.accent }

  /// The line under the title. `isStale` turns at the moment the app named, even if it is closed.
  func note(isStale: Bool) -> NoteKind {
    if let end {
      return isStale || end <= Date() ? .words(dueLabel) : .ends(end)
    }
    return isStale ? .words(staleLabel) : .none
  }

  enum NoteKind {
    case ends(Date)
    case words(String)
    case none
  }
}

struct StudyActivityBanner: View {
  let state: StudyActivityAttributes.ContentState
  let isStale: Bool

  var body: some View {
    VStack(alignment: .leading, spacing: 3) {
      HStack(alignment: .center, spacing: 12) {
        StudyActivityTitle(state: state)
        Spacer(minLength: 0)
        StudyActivityTimer(state: state)
          .font(.system(.title, design: .default).weight(.medium))
          .frame(maxWidth: 116, alignment: .trailing)
          .layoutPriority(1)
      }
      StudyActivityNote(state: state, isStale: isStale)
    }
    .dynamicTypeSize(...DynamicTypeSize.accessibility1)
  }
}

struct StudyActivitySymbol: View {
  let state: StudyActivityAttributes.ContentState

  var body: some View {
    Image(systemName: state.onBreak ? "pause.fill" : "timer")
      .foregroundStyle(state.tint)
      .accessibilityLabel(state.spoken)
  }
}

struct StudyActivityTitle: View {
  let state: StudyActivityAttributes.ContentState

  var body: some View {
    VStack(alignment: .leading, spacing: 1) {
      Text(state.status)
        .font(.subheadline.weight(.semibold))
        .foregroundStyle(state.tint)
      Text(state.title)
        .font(.headline)
        .minimumScaleFactor(0.8)
    }
    .lineLimit(1)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(state.spoken)
  }
}

struct StudyActivityTimer: View {
  let state: StudyActivityAttributes.ContentState

  var body: some View {
    // iOS removes an activity after at most twelve hours, long before this range runs out.
    Text(timerInterval: state.timerStart...state.timerStart.addingTimeInterval(86_400), countsDown: false)
      .monospacedDigit()
      .multilineTextAlignment(.trailing)
      .lineLimit(1)
      .minimumScaleFactor(0.7)
      .foregroundStyle(state.onBreak ? state.tint : Color.primary)
  }
}

struct StudyActivityNote: View {
  let state: StudyActivityAttributes.ContentState
  let isStale: Bool

  var body: some View {
    HStack(spacing: 10) {
      switch state.note(isStale: isStale) {
      case .ends(let end):
        Text("\(state.endLabel) \(Text(end, style: .time))")
      case .words(let words):
        Text(words)
      case .none:
        EmptyView()
      }
      if let detail = state.detail {
        Text(detail)
          .monospacedDigit()
      }
    }
    .font(.footnote)
    .foregroundStyle(.secondary)
    .lineLimit(1)
    .minimumScaleFactor(0.8)
  }
}
