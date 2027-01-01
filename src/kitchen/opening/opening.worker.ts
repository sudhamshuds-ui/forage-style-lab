import { paintCoats, type Coats } from './coats';

/** The first picture is painted here, beside the page: that is busy getting the kitchen ready. */
let coats: Coats | null = null;
self.onmessage = ({ data }: MessageEvent<{ canvas: OffscreenCanvas; picture: ImageBitmap } | 'ready' | 'hurry' | 'stop'>) => {
  if (data === 'ready') coats?.ready();
  else if (data === 'hurry') coats?.hurry();
  else if (data === 'stop') coats?.stop();
  else coats = paintCoats(data.canvas, data.picture, (what) => self.postMessage(what));
};
