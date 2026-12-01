import { shareTranslation } from '../modules/verse-widget';
import { loadSettings, updateSettings } from '../src/settings';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../modules/verse-widget', () => ({ shareTranslation: jest.fn() }));

const plugin = require('../modules/verse-widget/app.plugin.js');
const AsyncStorage = require('@react-native-async-storage/async-storage');
const shared = shareTranslation as jest.Mock;

describe('translation of the widget', () => {
  beforeEach(() => shared.mockClear());

  test('the widget gets the stored translation when the app starts', async () => {
    await AsyncStorage.setItem('@bible:settings', JSON.stringify({ translation: 'rv1909' }));
    await loadSettings();
    expect(shared).toHaveBeenCalledWith('rv1909');
  });

  test('the widget gets a new translation', () => {
    updateSettings({ translation: 'bsb' });
    shared.mockClear();
    updateSettings({ translation: 'kjv' });
    expect(shared).toHaveBeenCalledTimes(1);
    expect(shared).toHaveBeenCalledWith('kjv');
  });

  test('other settings do not draw the widget again', () => {
    updateSettings({ translation: 'kjv', textSize: 2, hour: 7 });
    updateSettings({ marked: ['JHN.3.16'] });
    expect(shared).not.toHaveBeenCalled();
  });
});

describe('widget plugin', () => {
  const config = {
    name: 'My Bible Verses',
    version: '2.0.0',
    ios: { bundleIdentifier: 'com.example.verses', buildNumber: '7', appleTeamId: 'TEAM' },
  };

  test('the app group comes from the bundle identifier', () => {
    expect(plugin.appGroup(config)).toBe('group.com.example.verses');
  });

  test('the widget has the version and the app group of the app', () => {
    const info = plugin.widgetInfoPlist(config);
    expect(info.CFBundleShortVersionString).toBe('2.0.0');
    expect(info.CFBundleVersion).toBe('7');
    expect(info.VerseWidgetAppGroup).toBe('group.com.example.verses');
    expect(info.NSExtension.NSExtensionPointIdentifier).toBe('com.apple.widgetkit-extension');
  });

  test('each font of the widget is in node_modules', () => {
    const info = plugin.widgetInfoPlist(config);
    expect(info.UIAppFonts).toHaveLength(3);
    for (const font of plugin.FONTS) {
      expect(() => require(`../node_modules/${font}`)).not.toThrow();
      expect(info.UIAppFonts).toContain(font.split('/').pop());
    }
  });

  test('the widget target is an extension of the app', () => {
    const settings = plugin.widgetBuildSettings(config, '16.4');
    expect(settings.PRODUCT_BUNDLE_IDENTIFIER).toBe('"com.example.verses.widget"');
    expect(settings.DEVELOPMENT_TEAM).toBe('TEAM');
    expect(settings.IPHONEOS_DEPLOYMENT_TARGET).toBe('16.4');
  });
});
