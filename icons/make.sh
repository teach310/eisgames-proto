#!/bin/sh
# icon.svg から、public/ のアイコンを書き出す。絵を直したら、これを動かして、できた画像もコミットする。
# rsvg-convert が必要（Ubuntu は librsvg2-bin、Mac は Homebrew の librsvg に入っている）。
set -eu
cd "$(dirname "$0")"

write() {
  rsvg-convert --background-color='#8ed8f5' --width="$1" --height="$1" --output="../public/$2"
}

write 48 favicon.png < icon.svg
write 180 apple-touch-icon.png < icon.svg
write 192 icon-192.png < icon.svg
write 512 icon-512.png < icon.svg
# Android では、丸やしずくの形に切り抜かれる。真ん中の、直径が 8 割の円に絵が収まるように、まわりを広く書き出す。
sed 's/viewBox="0 0 512 512"/viewBox="-88 -88 688 688"/' icon.svg | write 512 icon-maskable-512.png
