// 화면이 끊기지 않게, 관절 찾기는 뒤에서 따로 돌린다
import { createFinder } from './pose.mjs';
const ready = createFinder(new URL('./', import.meta.url).href);
ready.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e?.message || e) }));
onmessage = async ({ data }) => {
  const finder = await ready;
  if (data.reset) return finder.reset();
  try {
    const found = await finder.find(data.image, data.image.width, data.image.height);
    postMessage({ id: data.id, found, image: data.image }, [data.image]);
  } catch (e) { postMessage({ id: data.id, error: String(e?.message || e) }); }
};
