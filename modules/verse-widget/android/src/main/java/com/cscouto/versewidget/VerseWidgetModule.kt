package com.cscouto.versewidget

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class VerseWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VerseWidget")

    Function("setTranslation") { id: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      Verses.shareTranslation(context, id)
      VerseWidgetProvider.refresh(context)
    }
  }
}
