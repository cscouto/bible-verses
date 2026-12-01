#!/bin/zsh
# Takes the raw screens for the store images, in each language, into AppStore/raw.
# Before: start the bundler (npm start) and install a debug build on the simulator.
# Usage: AppStore/capture.sh [simulator name or identifier]

set -e
cd "$(dirname "$0")/.."

DEVICE=${1:-"iPhone 17 Pro"}
APP=com.cscouto.mybibleverses
# The days of John 3:16 and of Psalm 23:1-3.
DATE=2028-02-17
DARK_DATE=2028-01-31
MARKED=JHN.3.16,PSA.23.1-3,ISA.40.31,PHP.4.13,ROM.8.28,JOS.1.9

xcrun simctl bootstatus "$DEVICE" -b > /dev/null
xcrun simctl status_bar "$DEVICE" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3

# shot <language> <locale> <name> <appearance> <scene>
shot() {
  xcrun simctl ui "$DEVICE" appearance $4
  xcrun simctl terminate "$DEVICE" $APP > /dev/null 2>&1 || true
  xcrun simctl launch "$DEVICE" $APP -AppleLanguages "($1)" -AppleLocale $2 -scene "ads=0&date=$DATE&$5" > /dev/null
  sleep 6
  mkdir -p AppStore/raw/$1
  xcrun simctl io "$DEVICE" screenshot AppStore/raw/$1/$3.png > /dev/null 2>&1
  echo "raw/$1/$3.png"
}

# The Bible translation of each language.
typeset -A translation=(en bsb pt bpm es rv1909)
typeset -A locale=(en en_US pt pt_BR es es_MX)

for language in en pt es; do
  base="tr=${translation[$language]}&reminder=09:00&marked=$MARKED"
  shot $language ${locale[$language]} today light "$base"
  shot $language ${locale[$language]} reminder light "$base&sheet=daily"
  shot $language ${locale[$language]} turn light "$base&turn=0.6"
  shot $language ${locale[$language]} marked light "$base&sheet=marked"
  shot $language ${locale[$language]} translation light "$base&sheet=translation"
  shot $language ${locale[$language]} dark dark "$base&date=$DARK_DATE"
done

xcrun simctl ui "$DEVICE" appearance light
