import { Image, NativeModules } from 'react-native';
import RNFS from 'react-native-fs';
import {
  loadThumbnail,
  peekThumbnail,
  removeThumbnail,
} from '../src/services/thumbnails';
import { files as disk } from './helpers/speech';

const render = jest.fn(async (_path: string, _type: string, output: string) => {
  disk.set(output, 'jpeg');
});

/** A document that no other test has used, since results are remembered. */
let count = 0;
function makeDocument() {
  const path = `/docs/OrganicReader/documents/${++count}.docx`;
  disk.set(path, 'contents');
  return { uri: `file://${path}`, type: 'DOCX' as const };
}
const pictures = () => [...disk.keys()].filter(path => path.endsWith('.jpg'));
const editedAt = (mtime: number) =>
  (RNFS.stat as jest.Mock).mockResolvedValueOnce({ mtime });

beforeEach(() => {
  disk.clear();
  render.mockClear();
  NativeModules.Thumbnails = { render };
  jest
    .spyOn(Image, 'getSize')
    .mockImplementation(async () => ({ width: 300, height: 400 }));
});
afterEach(() => jest.restoreAllMocks());

it('draws a page once, however many places show it', async () => {
  const document = makeDocument();
  expect(peekThumbnail(document)).toBeUndefined();
  const [first, second] = await Promise.all([
    loadThumbnail(document),
    loadThumbnail(document),
  ]);
  expect(first).toEqual({
    uri: `file://${pictures()[0]}`,
    aspectRatio: 0.75,
  });
  expect(second).toBe(first);
  expect(peekThumbnail(document)).toBe(first);
  expect(render).toHaveBeenCalledTimes(1);
});

it('redraws an edited document and drops the old picture', async () => {
  const document = makeDocument();
  const before = await loadThumbnail(document);
  editedAt(1000);
  const after = await loadThumbnail(document);
  expect(after!.uri).not.toBe(before!.uri);
  expect(pictures()).toHaveLength(1);
});

it('gives up on a document that cannot be drawn, but not on the next', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  render.mockRejectedValueOnce(new Error('damaged'));
  const [damaged, intact] = [makeDocument(), makeDocument()];
  expect(
    await Promise.all([loadThumbnail(damaged), loadThumbnail(intact)]),
  ).toEqual([null, expect.objectContaining({ aspectRatio: 0.75 })]);
  await loadThumbnail(damaged);
  expect(render).toHaveBeenCalledTimes(2);
  expect(warn).toHaveBeenCalledTimes(1);
});

it('has nothing to show for a missing document', async () => {
  const document = makeDocument();
  disk.clear();
  expect(await loadThumbnail(document)).toBeNull();
  expect(render).not.toHaveBeenCalled();
});

it('removes the picture of a deleted document', async () => {
  const document = makeDocument();
  await loadThumbnail(document);
  await removeThumbnail(document.uri);
  expect(pictures()).toEqual([]);
});
