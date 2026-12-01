import Foundation

/// A passage as it is in `src/data/<translation>.json`.
struct Verse: Decodable {
  let book: String
  let chapter: Int
  let verses: String
  let text: String

  /// The same rule as `reference` in `src/verses.ts`.
  var reference: String {
    let name = book == "Psalms" ? "Psalm" : book
    return "\(name) \(chapter):\(verses.replacingOccurrences(of: "-", with: "–"))"
  }
}

enum Verses {
  private struct File: Decodable {
    let verses: [Verse]
  }

  /// The translation that the app shared. Before the first start of the app, it follows the language of the device.
  static var translation: String {
    let group = Bundle.main.object(forInfoDictionaryKey: "VerseWidgetAppGroup") as? String
    if let shared = group.flatMap(UserDefaults.init(suiteName:))?.string(forKey: "translation") {
      return shared
    }
    let language = Locale.preferredLanguages.first ?? "en"
    if language.hasPrefix("pt") { return "bpm" }
    if language.hasPrefix("es") { return "rv1909" }
    return "bsb"
  }

  static func load(_ translation: String) -> [Verse] {
    let url = Bundle.main.url(forResource: translation, withExtension: "json")
      ?? Bundle.main.url(forResource: "bsb", withExtension: "json")
    guard let url, let data = try? Data(contentsOf: url) else { return [] }
    return (try? JSONDecoder().decode(File.self, from: data).verses) ?? []
  }

  /// The count of local calendar days since 1 January 1970. The same rule as `dayNumber` in `src/verses.ts`.
  static func dayNumber(_ date: Date, timeZone: TimeZone = .current) -> Int {
    var local = Calendar(identifier: .gregorian)
    local.timeZone = timeZone
    var utc = Calendar(identifier: .gregorian)
    utc.timeZone = TimeZone(identifier: "UTC")!
    let day = local.dateComponents([.year, .month, .day], from: date)
    let midnight = utc.date(from: day) ?? date
    return Int((midnight.timeIntervalSince1970 / 86_400).rounded(.down))
  }

  /// The passage of a calendar day. The app and the notification use the same rule.
  static func verse(on date: Date, in verses: [Verse]) -> Verse? {
    verses.isEmpty ? nil : verses[dayNumber(date) % verses.count]
  }
}
