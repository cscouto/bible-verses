import { requireOptionalNativeModule } from 'expo';

type VerseWidgetModule = {
  setTranslation(id: string): void;
};

const native = requireOptionalNativeModule<VerseWidgetModule>('VerseWidget');

/**
 * Gives the translation to the home-screen widget and draws the widget again.
 * The widget has the verses in its own bundle. It needs only the translation.
 */
export function shareTranslation(id: string): void {
  native?.setTranslation(id);
}
