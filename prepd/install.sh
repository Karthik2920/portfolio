#!/bin/sh
# Installs Prepd on a Mac:  curl -fsSL https://karthiksaraf.dev/prepd/install.sh | sh
# It downloads the app, checks it's exactly the file we published, and puts it in Applications. No password needed.
set -eu
VERSION="1.0.2"
SUM="988ce6a72e8202173b6706f06ea6a4ad95ca7a8f026842d2d76dc6f89ca06b35"
URL="${PREPD_URL:-https://github.com/Karthik2920/prepd-download/releases/download/v$VERSION/Prepd-$VERSION-arm64.dmg}"

stop() { echo "$1" >&2; exit 1; }

main() {
  [ "$(uname -s)" = "Darwin" ] || stop "Prepd only runs on a Mac for now."
  [ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = "1" ] || stop "Prepd needs a Mac with an Apple chip (M1 or newer)."
  [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 13 ] || stop "Prepd needs macOS 13 or later."

  to="${PREPD_TO:-/Applications}"
  [ -w "$to" ] || { to="$HOME/Applications"; mkdir -p "$to"; }
  app="$to/Prepd.app"
  if pgrep -x Prepd >/dev/null 2>&1; then stop "Prepd is open. Quit it, then run this again."; fi

  tmp="$(mktemp -d)"
  trap 'hdiutil detach "$tmp/disk" -quiet >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
  trap 'exit 1' INT TERM

  echo "Downloading Prepd (about 165 MB)..."
  curl -fL --progress-bar --retry 2 -o "$tmp/Prepd.dmg" "$URL" || stop "The download didn't finish. Check your internet and try again."
  [ "$(shasum -a 256 "$tmp/Prepd.dmg" | cut -d' ' -f1)" = "$SUM" ] || stop "The download doesn't match what we published, so it wasn't installed. Please try again."

  echo "Putting it in $to..."
  mkdir "$tmp/disk"
  hdiutil attach "$tmp/Prepd.dmg" -nobrowse -readonly -quiet -mountpoint "$tmp/disk" || stop "Couldn't open the download. Please try again."
  # Copy fully first, then swap, so a failed copy never leaves you without the old one.
  new="$to/.Prepd-new-$$.app"
  ditto "$tmp/disk/Prepd.app" "$new" || { rm -rf "$new"; stop "Couldn't copy Prepd. Is there enough space?"; }
  rm -rf "$app"
  mv "$new" "$app"

  echo "Done. Prepd is in $to. Your saved work is untouched."
  [ -n "${PREPD_QUIET:-}" ] || open "$app"
}
main
