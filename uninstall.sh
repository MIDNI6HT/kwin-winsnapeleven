#!/bin/bash
# Remove the WinSnapEleven KWin script, its shortcuts, and give Meta+Arrow keys back to KDE.

ID="winsnapeleven"

kglobalaccel() { busctl --user call org.kde.kglobalaccel /kglobalaccel org.kde.KGlobalAccel "$@"; }
is_loaded()    { busctl --user call org.kde.KWin /Scripting org.kde.kwin.Scripting isScriptLoaded s "$ID" | grep -q true; }
unload()       { busctl --user call org.kde.KWin /Scripting org.kde.kwin.Scripting unloadScript s "$ID" >/dev/null; }

# 1. Disable the script and stop it, then wait until KWin has really stopped it.
#    If the files were deleted while it was still running, KWin would keep it running.
kwriteconfig6 --file kwinrc --group Plugins --key "${ID}Enabled" false
unload
for _ in $(seq 50); do
  is_loaded || break
  sleep 0.1
done
if is_loaded; then
  echo "KWin did not stop the script. Nothing was removed. Log out and back in, then run this again." >&2
  exit 1
fi

# 2. Remove the script files
if kpackagetool6 --type=KWin/Script --list | grep -qx "$ID"; then
  kpackagetool6 --type=KWin/Script -r "$ID"
fi

# 3. Remove the script's shortcuts from System Settings.
#    KWin keeps a script's shortcuts after the script is removed, so delete them here.
#    These names must match the first argument of registerShortcut() in contents/code/main.js.
for k in Up Down Left Right; do
  kglobalaccel unregister ss kwin "$ID $k" >/dev/null
done

# 4. Give Meta+Arrow keys back to KDE's quick tiling
bind() { kglobalaccel setForeignShortcutKeys 'asa(ai)' 4 kwin "$1" "" "" 1 4 "$2" 0 0 0; }
bind "Window Quick Tile Left"   285212690
bind "Window Quick Tile Top"    285212691
bind "Window Quick Tile Right"  285212692
bind "Window Quick Tile Bottom" 285212693

echo "Uninstalled. Meta+Arrow keys are back to KDE's quick tiling."
