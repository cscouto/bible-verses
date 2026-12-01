import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import mobileAds, { AdsConsent, BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

const UNIT_ID = __DEV__
  ? TestIds.ADAPTIVE_BANNER
  : Platform.select({
      ios: 'ca-app-pub-6187514198107367/4665015573',
      android: 'ca-app-pub-6187514198107367/2038852234',
      default: TestIds.ADAPTIVE_BANNER,
    });

/**
 * The banner at the bottom of the screen.
 * It asks Google for the consent message first, where the law requires one, and then loads the ad.
 * The banner loads also when there is no consent message, as in version 1.
 */
export function AdBanner() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      await AdsConsent.gatherConsent().catch(() => {});
      await mobileAds()
        .initialize()
        .catch(() => {});
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!ready) return null;
  return (
    <View style={{ alignItems: 'center' }}>
      <BannerAd unitId={UNIT_ID} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}
