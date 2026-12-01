package com.cscouto.versewidget

import android.content.Context
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone
import org.json.JSONObject

/** A passage as it is in `src/data/<translation>.json`. */
class Verse(val text: String, val reference: String)

object Verses {
  private const val STORE = "verse_widget"
  private const val TRANSLATION = "translation"
  private const val DAY_MS = 86_400_000L

  /** Keeps the translation of the app for the widget. */
  fun shareTranslation(context: Context, id: String) {
    context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit().putString(TRANSLATION, id).apply()
  }

  /** The translation that the app shared. Before the first start of the app, it follows the language of the device. */
  fun translation(context: Context): String {
    val shared = context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(TRANSLATION, null)
    if (shared != null) return shared
    return when (Locale.getDefault().language) {
      "pt" -> "bpm"
      "es" -> "rv1909"
      else -> "bsb"
    }
  }

  /** The count of local calendar days since 1 January 1970. The same rule as `dayNumber` in `src/verses.ts`. */
  fun dayNumber(local: Calendar): Long {
    val utc = GregorianCalendar(TimeZone.getTimeZone("UTC"))
    utc.clear()
    utc.set(local.get(Calendar.YEAR), local.get(Calendar.MONTH), local.get(Calendar.DAY_OF_MONTH))
    return Math.floorDiv(utc.timeInMillis, DAY_MS)
  }

  /** The passage of a calendar day. The app and the notification use the same rule. */
  fun verseOn(context: Context, day: Calendar): Verse? {
    val id = translation(context)
    val verses = try {
      read(context, id)
    } catch (_: Exception) {
      try {
        read(context, "bsb")
      } catch (_: Exception) {
        return null
      }
    }
    val length = verses.length()
    if (length == 0) return null
    val item = verses.getJSONObject((dayNumber(day) % length).toInt())
    return Verse(item.getString("text"), reference(item))
  }

  private fun read(context: Context, id: String) =
    context.assets.open("verses/$id.json").bufferedReader().use { JSONObject(it.readText()).getJSONArray("verses") }

  /** The same rule as `reference` in `src/verses.ts`. */
  private fun reference(item: JSONObject): String {
    val book = item.getString("book").let { if (it == "Psalms") "Psalm" else it }
    return "$book ${item.getInt("chapter")}:${item.getString("verses").replace("-", "–")}"
  }
}
