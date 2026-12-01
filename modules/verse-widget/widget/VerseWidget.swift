import SwiftUI
import WidgetKit

struct VerseEntry: TimelineEntry {
  let date: Date
  let verse: Verse?
}

struct VerseProvider: TimelineProvider {
  /// The number of days in one timeline. The system asks for a new timeline after the last day.
  static let days = 30

  func placeholder(in context: Context) -> VerseEntry {
    entries(1)[0]
  }

  func getSnapshot(in context: Context, completion: @escaping (VerseEntry) -> Void) {
    completion(entries(1)[0])
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<VerseEntry>) -> Void) {
    let entries = entries(Self.days)
    let end = Calendar.current.date(byAdding: .day, value: 1, to: entries[entries.count - 1].date)!
    completion(Timeline(entries: entries, policy: .after(end)))
  }

  /// Gives one entry for each day. Each entry starts at midnight, so the verse changes without the app.
  private func entries(_ count: Int) -> [VerseEntry] {
    let verses = Verses.load(Verses.translation)
    let today = Calendar.current.startOfDay(for: Date())
    return (0..<count).map { offset in
      let day = Calendar.current.date(byAdding: .day, value: offset, to: today)!
      return VerseEntry(date: day, verse: Verses.verse(on: day, in: verses))
    }
  }
}

@main
struct VerseWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "VerseOfTheDay", provider: VerseProvider()) { entry in
      VerseWidgetView(entry: entry)
    }
    .configurationDisplayName(Strings.name)
    .description(Strings.description)
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    // The ribbon touches the top edge of the page.
    .contentMarginsDisabled()
  }
}

/// The text of the widget gallery. The widget has no other text of its own.
enum Strings {
  static let language = String((Locale.preferredLanguages.first ?? "en").prefix(2))

  static var name: String {
    switch language {
    case "pt": return "Versículo do dia"
    case "es": return "Versículo del día"
    default: return "Verse of the day"
    }
  }

  static var description: String {
    switch language {
    case "pt": return "O versículo de hoje, na sua tradução."
    case "es": return "El versículo de hoy, en tu traducción."
    default: return "The verse of today, in your translation."
    }
  }
}
