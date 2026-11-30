// play/gear-test.html: the Gear screen and the altar sheet over the two witches (default), #viewer the bangle and
// charm viewer, #fit the two witches wearing them.
const h = location.hash;
if (h.startsWith('#viewer')) import('./viewer.js').then(m => m.startViewer());
else if (h.startsWith('#fit')) import('./viewer.js').then(m => m.startFit());
else import('./screentest.js').then(m => m.startScreens());
