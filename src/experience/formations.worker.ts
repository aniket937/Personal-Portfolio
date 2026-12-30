import { generate } from "../formations/geometry";
type RequestData = {
  count: number;
  photo: ImageBitmap | null;
  targets: [number, number][];
};
self.onmessage = ({
  data: { count, photo, targets },
}: MessageEvent<RequestData>) => {
  for (const [id, step] of targets) {
    const { xyz, data } = generate(count, id, photo, step);
    self.postMessage(
      { key: id + ":" + step, xyz, data },
      { transfer: [xyz.buffer, data.buffer] },
    );
  }
  photo?.close();
  self.close();
};
