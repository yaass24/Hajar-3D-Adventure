#!/usr/bin/env bash
# Runs inside the emulator step of .github/workflows/native-poc.yml.
set +e
APK=android/app/build/outputs/apk/release/app-release.apk
PKG=com.hajar.landmarkquest
adb install -r "$APK" > out/logs/adb-install.log 2>&1; echo "android_install=$?" >> out/status.txt
adb logcat -c
T0=$(date +%s%3N)
adb shell am start -W -a android.intent.action.VIEW -d "hajar://tech-poc" $PKG > out/logs/am-start.log 2>&1
sleep 20; adb exec-out screencap -p > out/shots/android-poc-walk.png
for i in $(seq 1 30); do adb logcat -d | grep -q '"phase":"done"' && break; sleep 4; done
adb exec-out screencap -p > out/shots/android-poc-done.png
adb logcat -d > out/logs/logcat-full.log
grep -o '\[HAJAR_POC\].*' out/logs/logcat-full.log > out/logs/poc-lines.log
tail -1 out/logs/poc-lines.log | sed 's/^\[HAJAR_POC\] //' > out/android-poc.json
grep -E 'ReactNativeJS|AndroidRuntime|FATAL|EXGL|expo-gl' out/logs/logcat-full.log | tail -200 > out/logs/logcat-js.log
adb shell dumpsys meminfo $PKG > out/logs/meminfo.log 2>&1
adb shell dumpsys gfxinfo $PKG > out/logs/gfxinfo.log 2>&1
echo "launch_to_done_ms=$(( $(date +%s%3N) - T0 ))" >> out/status.txt
grep -q '"phase":"done"' out/android-poc.json && echo "android_poc=0" >> out/status.txt || echo "android_poc=1" >> out/status.txt
exit 0
