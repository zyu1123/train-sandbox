/**
 * Beside the page there is no document to ask for a sheet to draw on. This is
 * what all those get who ask for one all the same. It has to be there before
 * any of them is loaded, as some of them ask at once.
 */
function createElement(): OffscreenCanvas {
  const paper = new OffscreenCanvas(1, 1);
  // drawn on by the processor, which has to have a look at it afterwards; whoever asks for this again gets the same
  paper.getContext('2d', { willReadFrequently: true });
  return paper;
}

Object.assign(globalThis, { document: { createElement } });
