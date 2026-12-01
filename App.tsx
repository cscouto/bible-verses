import { IMFellDWPica_400Regular, IMFellDWPica_400Regular_Italic } from '@expo-google-fonts/im-fell-dw-pica';
import { IMFellDWPicaSC_400Regular } from '@expo-google-fonts/im-fell-dw-pica-sc';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Book } from './src/Book';
import { loadSettings, updateSettings } from './src/settings';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded] = useFonts({
    IMFellDWPica_400Regular,
    IMFellDWPica_400Regular_Italic,
    IMFellDWPicaSC_400Regular,
  });
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  useEffect(() => {
    loadSettings().then((settings) => {
      updateSettings({ launches: settings.launches + 1 });
      setSettingsLoaded(true);
    });
  }, []);

  const ready = fontsLoaded && settingsLoaded;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Book />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
