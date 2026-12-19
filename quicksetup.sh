#!/bin/bash
# Install (or update) the WinSnapEleven KWin script and give it the Meta+Arrow keys.

ID="winsnapeleven"
PACKAGE="$(dirname "$(readlink -f "$0")")/kwin-winsnapeleven.kwinscript"

kglobalaccel() { busctl --user call org.kde.kglobalaccel /kglobalaccel org.kde.KGlobalAccel "$@"; }
is_loaded()    { busctl --user call org.kde.KWin /Scripting org.kde.kwin.Scripting isScriptLoaded s "$ID" | grep -q true; }
reconfigure()  { busctl --user call org.kde.KWin /KWin org.kde.KWin reconfigure; }
unload()       { busctl --user call org.kde.KWin /Scripting org.kde.kwin.Scripting unloadScript s "$ID" >/dev/null; }

# Wait up to 5 s for KWin to finish loading/unloading the script ("true" or "false").
wait_loaded() {
  for _ in $(seq 50); do
    if [ "$1" = true ] && is_loaded; then return 0; fi
    if [ "$1" = false ] && ! is_loaded; then return 0; fi
    sleep 0.1
  done
  return 1
}

if [ ! -f "$PACKAGE" ]; then
  echo "Package not found: $PACKAGE" >&2
  exit 1
fi

# 1. If an older version is running, stop it first.
#    KWin keeps running a loaded script even after its files are replaced or removed.
if is_loaded; then
  kwriteconfig6 --file kwinrc --group Plugins --key "${ID}Enabled" false
  unload
  wait_loaded false || { echo "KWin did not unload the old version. Log out and back in, then run this again." >&2; exit 1; }
fi

# 2. Remove KDE's Meta+Arrow quick-tile shortcuts
for a in "Window Quick Tile Left" "Window Quick Tile Right" "Window Quick Tile Top" "Window Quick Tile Bottom"; do
  kglobalaccel setForeignShortcutKeys 'asa(ai)' 4 kwin "$a" "" "" 0
done

# 3. Install or update the package, then enable it
if kpackagetool6 --type=KWin/Script --list | grep -qx "$ID"; then
  kpackagetool6 --type=KWin/Script -u "$PACKAGE" || exit 1
else
  kpackagetool6 --type=KWin/Script -i "$PACKAGE" || exit 1
fi
kwriteconfig6 --file kwinrc --group Plugins --key "${ID}Enabled" true
reconfigure
wait_loaded true || { echo "KWin did not load the script. Check System Settings -> Window Management -> KWin Scripts." >&2; exit 1; }

# 4. Make sure the script's shortcuts hold the Meta+Arrow keys.
#    These names must match the first argument of registerShortcut() in contents/code/main.js.
bind() { kglobalaccel setForeignShortcutKeys 'asa(ai)' 4 kwin "$1" "" "" 1 4 "$2" 0 0 0; }
bind "$ID Left"  285212690
bind "$ID Up"    285212691
bind "$ID Right" 285212692
bind "$ID Down"  285212693

echo "Installed. Meta+Arrow keys now use WinSnapEleven."
