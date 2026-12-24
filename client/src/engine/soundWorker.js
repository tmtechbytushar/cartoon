/** Makes the effects away from the page, so that the picture never stutters. */
import { make } from './soundKit';

self.onmessage = ({ data: name }) => {
  const sound = make(name);
  self.postMessage({ name, ...sound }, [sound.data.buffer]);
};
