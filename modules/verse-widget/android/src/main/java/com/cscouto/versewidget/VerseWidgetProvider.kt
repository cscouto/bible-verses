package com.cscouto.versewidget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.icu.text.DateFormat
import android.icu.util.ULocale
import android.text.SpannableString
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.text.style.RelativeSizeSpan
import android.widget.RemoteViews
import java.util.Calendar
import java.util.Date
import java.util.GregorianCalendar

/** The home-screen widget with the verse of the day. */
class VerseWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    draw(context, manager, ids)
    scheduleMidnight(context)
  }

  // The system sends these when the alarm of midnight comes or the clock, the time zone or the language changes.
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      ACTION_REFRESH,
      Intent.ACTION_TIME_CHANGED,
      Intent.ACTION_TIMEZONE_CHANGED,
      Intent.ACTION_LOCALE_CHANGED -> refresh(context)
      else -> super.onReceive(context, intent)
    }
  }

  override fun onDisabled(context: Context) {
    context.getSystemService(AlarmManager::class.java).cancel(refreshIntent(context))
  }

  companion object {
    private const val ACTION_REFRESH = "com.cscouto.versewidget.REFRESH"
    private const val OPENING = "“\"‘'«¿¡(["

    /** Draws each widget again. It does nothing when the home screen has no widget. */
    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, VerseWidgetProvider::class.java))
      if (ids.isEmpty()) return
      draw(context, manager, ids)
      scheduleMidnight(context)
    }

    private fun draw(context: Context, manager: AppWidgetManager, ids: IntArray) {
      val today = GregorianCalendar()
      val verse = Verses.verseOn(context, today) ?: return
      val views = RemoteViews(context.packageName, R.layout.verse_widget)
      views.setTextViewText(R.id.verse_widget_day, dayLabel(today.time))
      views.setTextViewText(R.id.verse_widget_text, verseText(context, verse.text))
      views.setTextViewText(R.id.verse_widget_reference, verse.reference)
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { launch ->
        val open = PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        views.setOnClickPendingIntent(android.R.id.background, open)
      }
      manager.updateAppWidget(ids, views)
    }

    /** The day in the language of the device, as on the page of the app. */
    private fun dayLabel(date: Date): String {
      val day = DateFormat.getInstanceForSkeleton("EEEEMMMMd", ULocale.getDefault()).format(date)
      return day.replaceFirstChar { it.titlecase() }
    }

    /** The verse with a large red first letter, as on the page of the app. */
    private fun verseText(context: Context, text: String): CharSequence {
      val initial = text.indexOfFirst { it !in OPENING }
      if (initial < 0) return text
      val styled = SpannableString(text)
      styled.setSpan(RelativeSizeSpan(1.6f), initial, initial + 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      styled.setSpan(ForegroundColorSpan(context.getColor(R.color.verse_widget_red)), initial, initial + 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      return styled
    }

    /**
     * Sets an alarm for the start of the next day.
     * The alarm does not wake the device. The system gives it in the 10 minutes after midnight.
     */
    private fun scheduleMidnight(context: Context) {
      val midnight = GregorianCalendar().apply {
        add(Calendar.DAY_OF_MONTH, 1)
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }
      val alarms = context.getSystemService(AlarmManager::class.java)
      alarms.setWindow(AlarmManager.RTC, midnight.timeInMillis, 10 * 60 * 1000L, refreshIntent(context))
    }

    private fun refreshIntent(context: Context): PendingIntent {
      val intent = Intent(context, VerseWidgetProvider::class.java).setAction(ACTION_REFRESH)
      return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
  }
}
