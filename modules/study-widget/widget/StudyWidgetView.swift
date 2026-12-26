import SwiftUI
import WidgetKit

struct StudyWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: StudyEntry

  var body: some View {
    StudyWidgetLayout(entry: entry, family: family)
      .widgetURL(WidgetLink.study)
      .widgetCardBackground()
  }
}

/// The drawing itself, apart from WidgetKit's environment.
struct StudyWidgetLayout: View {
  let entry: StudyEntry
  let family: WidgetFamily

  private var labels: StudySnapshot.Labels { entry.labels }
  private var content: StudySnapshot.Entry { entry.content }

  var body: some View {
    layout
      .accessibilityElement(children: .ignore)
      .accessibilityLabel(content.spoken)
  }

  @ViewBuilder
  private var layout: some View {
    switch family {
    case .accessoryInline: Text(content.inline)
    case .accessoryCircular: circular
    case .accessoryRectangular: rectangular
    case .systemMedium: medium
    default: small
    }
  }

  // MARK: Home screen

  private var small: some View {
    VStack(alignment: .leading, spacing: 0) {
      heading
      Spacer(minLength: 4)
      lead
      Spacer(minLength: 6)
      // The largest text sizes keep the total and the streak and give up the breakdown.
      if let counts = content.counts, counts.total > 0 {
        ViewThatFits(in: .vertical) {
          VStack(alignment: .leading, spacing: 6) {
            breakdownRow(counts)
            streak
          }
          streak
        }
      } else {
        streak
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .dynamicTypeSize(...DynamicTypeSize.accessibility1)
  }

  private var medium: some View {
    HStack(alignment: .top, spacing: 20) {
      VStack(alignment: .leading, spacing: 0) {
        heading
        Spacer(minLength: 4)
        lead
        Spacer(minLength: 6)
        streak
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)

      if let counts = content.counts, counts.total > 0 {
        VStack(spacing: 0) {
          breakdownLine(labels.new, counts.new, Palette.new)
          Divider()
          breakdownLine(labels.learning, counts.learning, Palette.learning)
          Divider()
          breakdownLine(labels.review, counts.review, Palette.review)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
      }
    }
    .dynamicTypeSize(...DynamicTypeSize.accessibility1)
  }

  private var heading: some View {
    Text(labels.today)
      .font(.subheadline.weight(.semibold))
      .foregroundStyle(Palette.accent)
      .widgetAccentable()
      .lineLimit(1)
  }

  @ViewBuilder
  private var lead: some View {
    if let counts = content.counts, counts.total > 0 {
      VStack(alignment: .leading, spacing: 0) {
        Text(counts.total, format: .number)
          .font(.system(.largeTitle, design: .default).weight(.semibold))
          .monospacedDigit()
          .foregroundStyle(Palette.textPrimary)
          .lineLimit(1)
          .minimumScaleFactor(0.6)
        Text(content.message)
          .font(.footnote)
          .foregroundStyle(Palette.textSecondary)
          .lineLimit(1)
          .minimumScaleFactor(0.8)
      }
    } else {
      Text(content.message)
        .font(.headline)
        .foregroundStyle(Palette.textPrimary)
        .lineLimit(3)
        .minimumScaleFactor(0.75)
    }
  }

  @ViewBuilder
  private var streak: some View {
    if let streak = content.streak {
      Text(streak)
        .font(.caption)
        .foregroundStyle(Palette.textSecondary)
        .lineLimit(1)
        .minimumScaleFactor(0.8)
    }
  }

  private func breakdownRow(_ counts: StudySnapshot.Counts) -> some View {
    // As wide as their words, so the longest one is not set smaller than the other two.
    HStack(alignment: .top, spacing: 0) {
      breakdownColumn(labels.new, counts.new, Palette.new)
      Spacer(minLength: 6)
      breakdownColumn(labels.learning, counts.learning, Palette.learning)
      Spacer(minLength: 6)
      breakdownColumn(labels.review, counts.review, Palette.review)
    }
  }

  private func breakdownColumn(_ label: String, _ value: Int, _ color: Color) -> some View {
    VStack(alignment: .leading, spacing: 0) {
      Text(value, format: .number)
        .font(.subheadline.weight(.semibold))
        .monospacedDigit()
        .foregroundStyle(color)
      Text(label)
        .font(.caption2)
        .foregroundStyle(Palette.textSecondary)
    }
    .lineLimit(1)
    .minimumScaleFactor(0.7)
  }

  private func breakdownLine(_ label: String, _ value: Int, _ color: Color) -> some View {
    HStack {
      Text(label)
        .font(.subheadline)
        .foregroundStyle(Palette.textSecondary)
      Spacer(minLength: 8)
      Text(value, format: .number)
        .font(.body.weight(.semibold))
        .monospacedDigit()
        .foregroundStyle(color)
    }
    .lineLimit(1)
    .minimumScaleFactor(0.7)
    .frame(maxHeight: .infinity)
  }

  // MARK: Lock screen

  private var circular: some View {
    ZStack {
      AccessoryWidgetBackground()
      if let counts = content.counts {
        VStack(spacing: 0) {
          Text(counts.total, format: .number)
            .font(.title2.weight(.semibold))
            .monospacedDigit()
            .minimumScaleFactor(0.5)
            .widgetAccentable()
          Text(labels.cards)
            .font(.caption2)
            .minimumScaleFactor(0.7)
        }
        .lineLimit(1)
        .padding(6)
      } else {
        Image(systemName: "rectangle.on.rectangle")
          .font(.title3)
      }
    }
  }

  private var rectangular: some View {
    VStack(alignment: .leading, spacing: 1) {
      Text(content.inline)
        .font(.headline)
        .widgetAccentable()
        .lineLimit(content.counts == nil ? 2 : 1)
      if let counts = content.counts, counts.total > 0 {
        Text("\(labels.new) \(counts.new)  \(labels.learning) \(counts.learning)  \(labels.review) \(counts.review)")
          .font(.caption)
          .lineLimit(1)
      }
      if let streak = content.streak {
        Text(streak)
          .font(.subheadline)
          .foregroundStyle(.secondary)
          .lineLimit(1)
      }
    }
    .minimumScaleFactor(0.75)
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

extension View {
  /// iOS 17 asks for the background apart, so StandBy and the tinted home screen can take it away;
  /// iOS 16 has neither that nor the widget margins that came with it.
  @ViewBuilder
  func widgetCardBackground() -> some View {
    if #available(iOS 17.0, *) {
      containerBackground(for: .widget) { Palette.card }
    } else {
      modifier(LegacyWidgetCard())
    }
  }
}

private struct LegacyWidgetCard: ViewModifier {
  @Environment(\.widgetFamily) private var family

  func body(content: Content) -> some View {
    switch family {
    case .systemSmall, .systemMedium: content.padding(16).background(Palette.card)
    default: content
    }
  }
}
