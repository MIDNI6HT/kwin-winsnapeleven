# kwin-winsnapeleven
Windows 11 like snapping functionalities for KDE plasma using a Kwin script.
Meta+Arrow keys maximize, minimize, and snap windows to halves and quarters. Pressing the opposite arrow takes the window back to where it was, the same way Windows does.

## Requirements

- KDE Plasma 6 (tested on Plasma 6.8, Wayland)

## Installation

> **Important:** If you are not using the quicksetup script (RECOMMENDED), do step 1 before step 2. KDE's built-in quick-tile shortcuts already use Meta+Arrow keys. If they still hold those keys when the script is enabled, the script's shortcuts can end up blank. To update, reinstall and then turn the script off and back on in **KWin Scripts** (or log out and back in) to load the new version.

### Command-line install (Recommended)

#### 1. Copy the repository

#### 2. Run the quicksetup script:

```bash
# 1. Make the quicksetup script executable
chmod +x ./quicksetup.sh

# 2. Install and enable the script
bash ./quicksetup.sh
```

### Manual Install (alternative)

#### 1. Free up the Meta+Arrow keys

1. Open **System Settings → Keyboard → Shortcuts**.

2. Select **KWin** and search for `Quick Tile`.

3. Remove the shortcut from each of these four actions:
   - Quick Tile Window to the Left (Meta+Left)
   - Quick Tile Window to the Right (Meta+Right)
   - Quick Tile Window to the Top (Meta+Up)
   - Quick Tile Window to the Bottom (Meta+Down)
   
4. Click **Apply**.

Meta+PgUp (maximize) and Meta+PgDown (minimize) are not affected.

#### 2. Install and enable the script

1. Download `kwin-winsnapeleven.kwinscript` from the [Releases](https://github.com/MIDNI6HT/kwin-winsnapeleven/releases) page.
2. Open **System Settings → Window Management → KWin Scripts**.
3. Click **Install from File…** and pick the downloaded file.
4. Tick **Windows 11 Style Snap** and click **Apply**.

#### 3. CHECK THE SHORTCUTS!

1. Open **System Settings → Keyboard → Shortcuts → KWin** and search for `WinSnapEleven`.
2. You should see four entries: Up, Down, Left and Right, set to Meta+Up, Meta+Down, Meta+Left and Meta+Right.
3. If any of them are blank, click the entry and press the key combination. If KDE reports a conflict, choose to reassign it.


## Uninstalling

### Command-line uninstall (Recommended)
```bash
# 1. Make the uninstall script executable
chmod +x ./uninstall.sh

# 2. run the uninstall script
bash ./uninstall.sh
```
### Manual uninstall (alternative)
1. In **System Settings → Window Management → KWin Scripts**, untick **Windows 11 Style Snap**, then delete it with the trash icon.
2. KWin keeps a script's shortcuts in **System Settings → Keyboard → Shortcuts** even after the script is removed, and System Settings has no button to delete them. Remove them with:
   ```bash
   for k in Up Down Left Right; do
     busctl --user call org.kde.kglobalaccel /kglobalaccel org.kde.KGlobalAccel \
       unregister ss kwin "winsnapeleven $k"
   done
   ```
3. In **System Settings → Keyboard → Shortcuts → KWin**, set the four **Quick Tile Window to the Left/Right/Top/Bottom** actions back to their defaults.


## Known limitations

- **Multiple monitors:** not tested. Pressing the same arrow again (for example Meta+← on a left-snapped window) hands over to KDE's own quick tiling, which may move the window to the next screen.
- **Meta+T tiling layouts:** windows placed in a custom tiling layout are treated as normal windows.
- **X11:** not tested.

## License

GPLv3. See [LICENSE](LICENSE).
