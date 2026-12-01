import { propose, type Rival } from "./propose";

self.onmessage = (event: MessageEvent<{ field: Rival[]; seed: number }>) => {
  const { field, seed } = event.data;
  self.postMessage(propose(field, seed));
};
