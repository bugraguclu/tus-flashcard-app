import SwiftUI
import WidgetKit

@main
struct TusAnkimWidgetBundle: WidgetBundle {
  var body: some Widget {
    StudyWidget()
    StudyLiveActivity()
  }
}

/// The app's palette (constants/theme.ts), light and dark.
enum Palette {
  static let accent = dynamic(light: 0x14998A, dark: 0x2DB3A3)
  static let card = dynamic(light: 0xFFFFFF, dark: 0x161A1C)
  static let textPrimary = dynamic(light: 0x24292C, dark: 0xEEF1F2)
  static let textSecondary = dynamic(light: 0x596166, dark: 0xB3BBBF)
  static let new = dynamic(light: 0x2B6EAB, dark: 0x5AA2E0)
  static let learning = dynamic(light: 0xC0650F, dark: 0xE3953A)
  static let review = dynamic(light: 0x1F8A52, dark: 0x3CB874)

  private static func dynamic(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? color(dark) : color(light) })
  }

  private static func color(_ hex: UInt32) -> UIColor {
    UIColor(
      red: CGFloat((hex >> 16) & 0xFF) / 255,
      green: CGFloat((hex >> 8) & 0xFF) / 255,
      blue: CGFloat(hex & 0xFF) / 255,
      alpha: 1
    )
  }
}

/// Handled in lib/widgetLink.ts.
enum WidgetLink {
  static let study = URL(string: "tusankim://widget/study")
  static let stopwatch = URL(string: "tusankim://widget/stopwatch")
}
