import React from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ReactTestInstance,
  ReactTestRenderer,
  act,
  create,
} from 'react-test-renderer';
import App from '../../App';
import { findModel } from '../../src/config/ttsModels';
import { StorageKeys } from '../../src/services/StorageKeys';
import { DocumentType } from '../../src/types';
import { engineCrashed, files, flush } from './speech';

export const DOCS = '/docs/OrganicReader/documents';
const VOICE = findModel('en');
export const TEXT = 'Number zero. Number one. Number two. Number three.';

let app: ReactTestRenderer;

export const root = () => app.root;

export const VOICE_DIR = `/docs/tts-models/${VOICE.voiceDirName}`;

function installVoice() {
  const espeak = '/docs/tts-models/espeak-ng-data';
  files.set(`${espeak}/data`, '');
  for (const path of [
    `${VOICE_DIR}/${VOICE.modelOnnxName}`,
    `${VOICE_DIR}/tokens.txt`,
    espeak,
  ]) {
    if (path !== espeak) files.set(path, '');
    files.set(`${path}.complete`, '');
  }
}

export async function launch({
  type = 'TXT' as DocumentType,
  progress = 0,
} = {}) {
  files.set(`${DOCS}/1.txt`, TEXT);
  await AsyncStorage.setItem(
    StorageKeys.LIBRARY,
    JSON.stringify([
      {
        id: 'book',
        name: 'My Book',
        type,
        dateAdded: '#1',
        lastOpenedAt: '2026-01-01T12:00:00.000Z',
        progress,
        uri: `file://${DOCS}/1.txt`,
      },
    ]),
  );
  await act(async () => {
    app = create(<App />);
  });
  await flush();
}

const textOf = (node: ReactTestInstance) =>
  node
    .findAllByType(Text)
    .map(text => [text.props.children].flat(Infinity).join(''));
export const isShown = (text: string) => textOf(app.root).includes(text);

/** Presses the innermost pressable with this label or text. */
export async function press(label: string) {
  const matches = app.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      (node.props.accessibilityLabel === label || textOf(node).includes(label)),
  );
  if (matches.length === 0) throw new Error(`Nothing to press: ${label}`);
  await act(async () => matches[matches.length - 1].props.onPress());
  await flush();
}

export const savedBook = async () =>
  JSON.parse((await AsyncStorage.getItem(StorageKeys.LIBRARY))!).find(
    ({ id }: { id: string }) => id === 'book',
  );

/** Gives every test a fresh app with one voice installed. Call at the top of a file. */
export function setUpApp() {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    files.clear();
    await AsyncStorage.clear();
    installVoice();
  });
  afterEach(async () => {
    expect(engineCrashed()).toBe(false);
    await act(async () => app.unmount());
    jest.useRealTimers();
  });
}
