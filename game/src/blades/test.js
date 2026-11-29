// play/blades-test.html: #viewer the blade viewer, #fit the blades on the witches, otherwise the test clearing.
import { startViewer, startFit } from './viewer.js';
const h = location.hash;
if (h.startsWith('#viewer')) startViewer();
else if (h.startsWith('#fit')) startFit();
else import('./clearing.js').then(m => m.startClearing());
