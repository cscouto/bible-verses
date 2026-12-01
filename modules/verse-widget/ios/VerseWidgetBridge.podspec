Pod::Spec.new do |s|
  s.name           = 'VerseWidgetBridge'
  s.version        = '1.0.0'
  s.summary        = 'Gives the translation of the app to the verse widget.'
  s.description    = 'Writes the translation to the app group and reloads the widget.'
  s.license        = 'MIT'
  s.author         = 'cscouto'
  s.homepage       = 'https://github.com/cscouto'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # The widget extension has its own files in ../widget. They are not part of this pod.
  s.source_files = '*.swift'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
