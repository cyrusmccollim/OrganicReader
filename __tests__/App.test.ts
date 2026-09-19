import { NativeModules, TextInput } from 'react-native';
import { act } from 'react-test-renderer';
import {
  DOCS,
  TEXT,
  isShown,
  launch,
  press,
  root,
  savedBook,
  setUpApp,
} from './helpers/app';
import { fakeEngine, files } from './helpers/speech';

setUpApp();
let spoken: string[];
beforeEach(() => {
  spoken = fakeEngine();
});

it('opens every tab', async () => {
  await launch();
  expect(isShown('Continue reading')).toBe(true);
  expect(isShown('Chat')).toBe(false);
  await press('Library');
  expect(isShown('1 document')).toBe(true);
  await press('Settings');
  expect(isShown('Dark mode')).toBe(true);
  await press('Deleted files');
  expect(isShown('Delete all')).toBe(false);
  await press('Back');
  expect(isShown('Dark mode')).toBe(true);
});

it('bookmarks a place once, and removes it on the second press', async () => {
  await launch({ progress: 0.5 });
  await press('My Book');
  await press('Add bookmark');
  await press('Remove bookmark');
  await press('Add bookmark');
  const [bookmark, ...others] = (await savedBook()).bookmarks;
  expect(bookmark).toMatchObject({ label: '50%', progress: 0.5 });
  expect(others).toEqual([]);
});

describe('editing', () => {
  async function edit(content: string) {
    await press('My Book');
    await press('Options');
    await press('Edit');
    const input = root()
      .findAllByType(TextInput)
      .find(node => node.props.multiline)!;
    expect(input.props.value).toBe(TEXT);
    await act(async () => input.props.onChangeText(content));
    await press('Save');
  }

  it('updates a text file in place and speaks the new text', async () => {
    await launch();
    await edit('Something else. Entirely.');
    expect(files.get(`${DOCS}/1.txt`)).toBe('Something else. Entirely.');
    await press('Play');
    expect(spoken[0]).toBe('Something else.');
  });

  it('never overwrites other formats, saving a copy instead', async () => {
    NativeModules.PdfExtractor = { extractText: async () => TEXT };
    await launch({ type: 'PDF' });
    await edit('Edited copy.');
    expect(files.get(`${DOCS}/1.txt`)).toBe(TEXT);
    expect([...files.values()]).toContain('Edited copy.');
    await press('Close');
    expect(isShown('My Book')).toBe(true);
    expect(isShown('Continue reading')).toBe(true);
    expect(isShown('Recent')).toBe(true);
  });
});
