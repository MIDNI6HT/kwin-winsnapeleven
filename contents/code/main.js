// Windows-style Snap for KWin (Plasma 6)
//
// Meta+Arrow state machine, modelled on Windows 10/11:
//
//   state        Up              Down            Left            Right
//   normal       maximize        minimize        snap left       snap right
//   maximized    -               restore         snap left       snap right
//   left half    top-left        bottom-left     (next screen)   restore
//   right half   top-right       bottom-right    restore         (next screen)
//   top-left     maximize        left half       (next screen)   restore
//   bottom-left  left half       minimize        (next screen)   restore
//   top-right    maximize        right half      restore         (next screen)
//   bottom-right right half      minimize        restore         (next screen)
//   top half     maximize        restore         top-left        top-right
//   bottom half  restore         minimize        bottom-left     bottom-right
//   minimized    restore (Up right after a Meta+Down minimize)
//
// "restore" means the exact size and position the window had before it was
// snapped or maximized. KWin keeps that geometry natively; this script only
// decides which native operation to run.

var EPS = 0.01;
var MIN_CAPTURE_MS = 500;

// Remember the window minimized with Meta+Down so Meta+Up can bring it back.
var lastMinimized = null;
var minimizedAt = 0;
var focusAfterMinimize = null;

function log(msg) {
    // Uncomment for debugging: journalctl --user -f | grep winsnapeleven
    // print("winsnapeleven: " + msg);
}

function isQuickTile(w) {
    var t = w.tile;
    if (!t) return false;
    var root = t;
    while (root.parent) root = root.parent;
    try {
        var tiling = workspace.tilingForScreen(w.output.name);
        if (tiling && tiling.rootTile === root) return false; // custom (Meta+T) layout tile
    } catch (e) {
        log("tilingForScreen failed: " + e);
    }
    return true;
}

function zoneOfRect(r) {
    var L = r.x < EPS;
    var R = r.x + r.width > 1 - EPS;
    var T = r.y < EPS;
    var B = r.y + r.height > 1 - EPS;
    if (L && !R && T && B) return "left";
    if (R && !L && T && B) return "right";
    if (T && !B && L && R) return "top";
    if (B && !T && L && R) return "bottom";
    if (L && !R && T && !B) return "topleft";
    if (L && !R && B && !T) return "bottomleft";
    if (R && !L && T && !B) return "topright";
    if (R && !L && B && !T) return "bottomright";
    return "normal";
}

function zoneOf(w) {
    if (w.fullScreen) return "fullscreen";
    if (w.maximizeMode === 3) return "maximized";
    if (isQuickTile(w)) return zoneOfRect(w.tile.relativeGeometry);
    if (w.maximizeMode !== 0) return "partialmax"; // only vertically or horizontally maximized
    return "normal";
}

function usable(w) {
    return w && !w.deleted && !w.specialWindow && w.moveable && !w.minimized;
}

// --- primitive operations (all native KWin) ---

var SLOT = {
    left: "slotWindowQuickTileLeft",
    right: "slotWindowQuickTileRight",
    topleft: "slotWindowQuickTileTopLeft",
    topright: "slotWindowQuickTileTopRight",
    bottomleft: "slotWindowQuickTileBottomLeft",
    bottomright: "slotWindowQuickTileBottomRight"
};

// Snap w to a zone. When w is already quick-tiled, assign the sibling tile
// directly: KWin's own quick-tile action refuses e.g. top-left -> left.
function tile(w, zone) {
    if (isQuickTile(w)) {
        var root = w.tile.parent;
        var kids = root ? root.tiles : [];
        for (var i = 0; i < kids.length; i++) {
            if (zoneOfRect(kids[i].relativeGeometry) === zone) {
                w.tile = kids[i];
                return;
            }
        }
    }
    nativeTile(w, zone);
}

// KWin's own quick-tile action. Pressing the same direction again lets KWin
// move the window on to the next screen, if there is one.
function nativeTile(w, zone) {
    workspace.activeWindow = w;
    workspace[SLOT[zone]]();
}

function restore(w) {
    if (w.tile) w.tile = null;
    if (w.maximizeMode !== 0) w.setMaximize(false, false);
}

function maximize(w) {
    if (!w.maximizable) return;
    if (w.tile) w.tile = null; // so a later restore returns to the normal geometry
    w.setMaximize(true, true);
}

function minimize(w) {
    if (!w.minimizable) return;
    lastMinimized = w;
    minimizedAt = Date.now();
    focusAfterMinimize = null;
    w.minimized = true;
}

function tryUnminimize() {
    if (!lastMinimized || lastMinimized.deleted || !lastMinimized.minimized) {
        lastMinimized = null;
        return false;
    }
    var active = workspace.activeWindow;
    // Only if the user has not moved focus elsewhere since the minimize.
    if (active && active !== focusAfterMinimize) {
        lastMinimized = null;
        return false;
    }
    var w = lastMinimized;
    lastMinimized = null;
    w.minimized = false;
    workspace.activeWindow = w;
    return true;
}

workspace.windowActivated.connect(function (w) {
    if (!lastMinimized) return;
    if (focusAfterMinimize === null && Date.now() - minimizedAt < MIN_CAPTURE_MS) {
        focusAfterMinimize = w; // KWin's automatic focus hand-off after the minimize
    } else if (w !== focusAfterMinimize) {
        lastMinimized = null; // user moved on; forget
    }
});

workspace.windowRemoved.connect(function (w) {
    if (w === lastMinimized) lastMinimized = null;
    if (w === focusAfterMinimize) focusAfterMinimize = null;
});

// --- key handlers ---

function onUp() {
    if (tryUnminimize()) return;
    var w = workspace.activeWindow;
    if (!usable(w)) return;
    switch (zoneOf(w)) {
        case "normal":
        case "partialmax":
        case "topleft":
        case "topright":
        case "top":
            maximize(w); break;
        case "left": tile(w, "topleft"); break;
        case "right": tile(w, "topright"); break;
        case "bottomleft": tile(w, "left"); break;
        case "bottomright": tile(w, "right"); break;
        case "bottom": restore(w); break;
    }
}

function onDown() {
    var w = workspace.activeWindow;
    if (!usable(w)) return;
    switch (zoneOf(w)) {
        case "normal":
        case "bottomleft":
        case "bottomright":
        case "bottom":
            minimize(w); break;
        case "maximized":
        case "partialmax":
        case "top":
            restore(w); break;
        case "left": tile(w, "bottomleft"); break;
        case "right": tile(w, "bottomright"); break;
        case "topleft": tile(w, "left"); break;
        case "topright": tile(w, "right"); break;
    }
}

function onLeft() {
    var w = workspace.activeWindow;
    if (!usable(w)) return;
    switch (zoneOf(w)) {
        case "normal":
        case "maximized":
        case "partialmax":
            tile(w, "left"); break;
        // Same direction again: let KWin decide (moves to the next screen if there is one).
        case "left": nativeTile(w, "left"); break;
        case "topleft": nativeTile(w, "topleft"); break;
        case "bottomleft": nativeTile(w, "bottomleft"); break;
        case "right":
        case "topright":
        case "bottomright":
            restore(w); break;
        case "top": tile(w, "topleft"); break;
        case "bottom": tile(w, "bottomleft"); break;
    }
}

function onRight() {
    var w = workspace.activeWindow;
    if (!usable(w)) return;
    switch (zoneOf(w)) {
        case "normal":
        case "maximized":
        case "partialmax":
            tile(w, "right"); break;
        case "right": nativeTile(w, "right"); break;
        case "topright": nativeTile(w, "topright"); break;
        case "bottomright": nativeTile(w, "bottomright"); break;
        case "left":
        case "topleft":
        case "bottomleft":
            restore(w); break;
        case "top": tile(w, "topright"); break;
        case "bottom": tile(w, "bottomright"); break;
    }
}

registerShortcut("winsnapeleven Up", "WinSnapEleven Up", "Meta+Up", onUp); // (maximize / quarter / restore)
registerShortcut("winsnapeleven Down", "WinSnapEleven Down", "Meta+Down", onDown); // (restore / quarter / minimize)
registerShortcut("winsnapeleven Left", "WinSnapEleven Left ", "Meta+Left", onLeft); // (snap left / restore)
registerShortcut("winsnapeleven Right", "WinSnapEleven Right", "Meta+Right", onRight); // (snap right / restore)
