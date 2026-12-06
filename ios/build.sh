#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
out=$(mktemp -d)
app="$out/Payload/Zachetka.app"
mkdir -p "$app"
cp ios/Info.plist dist/Zachetka.html "$app/"
cp icon120.png "$app/Icon60@2x.png"
cp icon180.png "$app/Icon60@3x.png"
plutil -lint "$app/Info.plist"
xcrun --sdk iphoneos swiftc -parse-as-library -swift-version 5 -O -target arm64-apple-ios15.0 -sdk "$(xcrun --sdk iphoneos --show-sdk-path)" ios/App.swift -o "$app/Zachetka"
file "$app/Zachetka" | grep arm64
(cd "$out" && zip -qr Zachetka-unsigned.ipa Payload)
cp "$out/Zachetka-unsigned.ipa" dist/
unzip -t dist/Zachetka-unsigned.ipa
