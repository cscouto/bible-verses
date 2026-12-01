import ExpoModulesCore
import WidgetKit

public class VerseWidgetModule: Module {
  public func definition() -> ModuleDefinition {
    Name("VerseWidget")

    // The config plugin writes the app group to the Info.plist of the app and of the widget.
    Function("setTranslation") { (id: String) in
      guard
        let group = Bundle.main.object(forInfoDictionaryKey: "VerseWidgetAppGroup") as? String,
        let store = UserDefaults(suiteName: group)
      else { return }
      store.set(id, forKey: "translation")
      WidgetCenter.shared.reloadAllTimelines()
    }
  }
}
