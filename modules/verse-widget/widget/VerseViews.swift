import SwiftUI
import WidgetKit

/// The colors of `src/theme.ts`.
struct Palette {
  let paper: Color
  let ink: Color
  let red: Color
  let redDeep: Color

  static let light = Palette(paper: Color(hex: 0xF3ECDD), ink: Color(hex: 0x1D1A16), red: Color(hex: 0xB2261C), redDeep: Color(hex: 0x8A1B14))
  static let dark = Palette(paper: Color(hex: 0x171411), ink: Color(hex: 0xEBE3D2), red: Color(hex: 0xE0594C), redDeep: Color(hex: 0xB2382D))
}

extension Color {
  init(hex: UInt32) {
    self.init(
      red: Double((hex >> 16) & 0xFF) / 255,
      green: Double((hex >> 8) & 0xFF) / 255,
      blue: Double(hex & 0xFF) / 255
    )
  }
}

/// The PostScript names of the IM Fell DW Pica files in the bundle.
enum Fell {
  static func roman(_ size: CGFloat) -> Font { .custom("IM_FELL_DW_Pica_Roman", fixedSize: size) }
  static func italic(_ size: CGFloat) -> Font { .custom("IM_FELL_DW_Pica_Italic", fixedSize: size) }
  static func smallCaps(_ size: CGFloat) -> Font { .custom("IM_FELL_DW_Pica_SC", fixedSize: size) }
}

struct VerseWidgetView: View {
  let entry: VerseEntry
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var scheme

  var body: some View {
    switch family {
    case .accessoryInline:
      Label(entry.verse?.reference ?? "", systemImage: "bookmark.fill")
    case .accessoryRectangular:
      LockScreenVerse(verse: entry.verse)
        .pageBackground(.clear)
    default:
      let palette = scheme == .dark ? Palette.dark : Palette.light
      Page(entry: entry, palette: palette, wide: family == .systemMedium)
        .pageBackground(palette.paper)
    }
  }
}

/// The page of the app in the size of a widget: the ribbon, the day, the two rules, the verse and its reference.
private struct Page: View {
  let entry: VerseEntry
  let palette: Palette
  let wide: Bool

  private let margin: CGFloat = 15
  private let ribbonWidth: CGFloat = 13
  private let ribbonLength: CGFloat = 31

  var body: some View {
    ZStack(alignment: .topLeading) {
      VStack(alignment: .leading, spacing: 0) {
        VStack(alignment: .leading, spacing: 4) {
          Text(dayLabel)
            .font(Fell.smallCaps(wide ? 12 : 11))
            .kerning(1)
            .foregroundColor(palette.red)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
          VStack(spacing: 2) {
            Rectangle().frame(height: 1.5)
            Rectangle().frame(height: 0.5)
          }
          .foregroundColor(palette.ink)
        }
        .padding(.leading, ribbonWidth + 9)

        if let verse = entry.verse {
          verseText(verse.text)
            .foregroundColor(palette.ink)
            .lineSpacing(1)
            .minimumScaleFactor(0.7)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .padding(.top, 5)
          Text(verse.reference)
            .font(Fell.italic(wide ? 14 : 12.5))
            .foregroundColor(palette.ink)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .frame(maxWidth: .infinity, alignment: .trailing)
        }
      }
      .padding(EdgeInsets(top: 11, leading: margin, bottom: 12, trailing: margin))

      Ribbon(color: palette.red, shade: palette.redDeep)
        .frame(width: ribbonWidth, height: ribbonLength)
        .padding(.leading, margin)
        .widgetAccentable()
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
  }

  /// The day in the language of the device, as on the page of the app.
  private var dayLabel: String {
    let locale = Locale(identifier: Locale.preferredLanguages.first ?? "en")
    let style = Date.FormatStyle(locale: locale)
      .weekday(wide ? .wide : .abbreviated)
      .day()
      .month(wide ? .wide : .abbreviated)
    let day = entry.date.formatted(style)
    return day.prefix(1).uppercased() + day.dropFirst()
  }

  /// The verse with a large red first letter. A long verse gets a smaller size.
  private func verseText(_ text: String) -> Text {
    let length = text.count
    let step = length <= 70 ? 0 : length <= 120 ? 1 : length <= 190 ? 2 : 3
    let size: CGFloat = wide ? [21, 18, 16, 14.5][step] : [15.5, 14, 12.5, 11.5][step]
    let lead = text.prefix { "“\"‘'«¿¡([".contains($0) }
    let rest = text.dropFirst(lead.count)
    guard let initial = rest.first else { return Text(text).font(Fell.roman(size)) }
    return Text(lead).font(Fell.roman(size))
      + Text(String(initial)).font(Fell.roman((size * 1.7).rounded())).foregroundColor(palette.red)
      + Text(rest.dropFirst()).font(Fell.roman(size))
  }
}

/// The verse on the Lock Screen. The system gives the color.
private struct LockScreenVerse: View {
  let verse: Verse?

  var body: some View {
    VStack(alignment: .leading, spacing: 1) {
      Text(verse?.reference ?? "")
        .font(Fell.smallCaps(13))
        .lineLimit(1)
        .widgetAccentable()
      Text(verse?.text ?? "")
        .font(Fell.roman(12.5))
        .lineLimit(3)
        .minimumScaleFactor(0.85)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
  }
}

/// The ribbon marker of the book, as in `src/components/Ribbon.tsx`. It hangs from the top and ends in a notch.
private struct Ribbon: View {
  let color: Color
  let shade: Color

  var body: some View {
    GeometryReader { proxy in
      let width = proxy.size.width
      let length = proxy.size.height
      let notch = width * 0.5
      let fold = width * 0.72
      Path { path in
        path.move(to: .zero)
        path.addLine(to: CGPoint(x: width, y: 0))
        path.addLine(to: CGPoint(x: width, y: length))
        path.addLine(to: CGPoint(x: width / 2, y: length - notch))
        path.addLine(to: CGPoint(x: 0, y: length))
        path.closeSubpath()
      }
      .fill(color)
      Path { path in
        path.move(to: CGPoint(x: fold, y: 0))
        path.addLine(to: CGPoint(x: width, y: 0))
        path.addLine(to: CGPoint(x: width, y: length))
        path.addLine(to: CGPoint(x: fold, y: length - notch * 0.56))
        path.closeSubpath()
      }
      .fill(shade)
    }
  }
}

private extension View {
  /// iOS 17 and later draw the background of a widget in a container.
  @ViewBuilder
  func pageBackground(_ color: Color) -> some View {
    if #available(iOSApplicationExtension 17.0, *) {
      containerBackground(color, for: .widget)
    } else {
      background(color)
    }
  }
}
