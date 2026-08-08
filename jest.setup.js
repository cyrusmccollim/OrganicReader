/** Stand-ins for native modules, which don't exist under Jest. */
/* eslint-env jest */
const { NativeModules } = require('react-native');

NativeModules.SimpleAudio = Object.fromEntries(
  [
    'play',
    'preWarm',
    'pause',
    'resume',
    'stop',
    'seekTo',
    'setRate',
    'addListener',
    'removeListeners',
  ].map(name => [name, jest.fn(async () => {})]),
);

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: View,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('hugeicons-react-native', () => {
  const Icon = () => null;
  return new Proxy({ __esModule: true }, { get: (t, k) => t[k] ?? Icon });
});

// An in-memory filesystem. `files` maps paths to contents (base64 for binaries).
jest.mock('react-native-fs', () => {
  const files = new Map();
  const directories = new Set();
  const isDirectory = path =>
    directories.has(path) ||
    [...files.keys()].some(file => file.startsWith(`${path}/`));
  const read = path => {
    if (!files.has(path)) throw new Error(`ENOENT: ${path}`);
    return files.get(path);
  };
  return {
    files,
    DocumentDirectoryPath: '/docs',
    CachesDirectoryPath: '/cache',
    exists: jest.fn(async path => files.has(path) || isDirectory(path)),
    mkdir: jest.fn(async path => {
      directories.add(path);
    }),
    readDir: jest.fn(async path => {
      const names = [...files.keys()]
        .filter(file => file.startsWith(`${path}/`))
        .map(file => file.slice(path.length + 1).split('/')[0]);
      return [...new Set(names)].map(name => ({ name }));
    }),
    readFile: jest.fn(async path => read(path)),
    read: jest.fn(async path => read(path)),
    stat: jest.fn(async path => ({ size: read(path).length, mtime: 0 })),
    writeFile: jest.fn(async (path, data) => {
      files.set(path, data);
    }),
    copyFile: jest.fn(async (from, to) => {
      files.set(to, read(from));
    }),
    moveFile: jest.fn(async (from, to) => {
      files.set(to, read(from));
      files.delete(from);
    }),
    unlink: jest.fn(async path => {
      const removed = [...files.keys()].filter(
        file => file === path || file.startsWith(`${path}/`),
      );
      if (removed.length === 0) throw new Error(`ENOENT: ${path}`);
      removed.forEach(file => files.delete(file));
    }),
    downloadFile: jest.fn(),
    stopDownload: jest.fn(),
  };
});

// The real engine kills the whole app when a voice file is missing or damaged,
// which no JavaScript can catch. Here it throws, and marks the crash for tests.
// A file is damaged when its contents start with "PARTIAL".
jest.mock('react-native-sherpa-onnx-offline-tts', () => {
  const { files } = require('react-native-fs');
  const isIntact = path => {
    const contents = [...files.keys()]
      .filter(file => file === path || file.startsWith(`${path}/`))
      .map(file => files.get(file));
    return contents.length > 0 && !contents.some(c => c.startsWith('PARTIAL'));
  };
  const engine = {
    crashed: false,
    generateAndSave: jest.fn(),
    initialize: jest.fn(async config => {
      const { speakerId: _, ...paths } = JSON.parse(config);
      const damaged = Object.values(paths).filter(p => p && !isIntact(p));
      if (damaged.length > 0) {
        engine.crashed = true;
        throw new Error(`The app crashed loading ${damaged.join(', ')}`);
      }
    }),
  };
  return { __esModule: true, default: engine };
});
jest.mock('react-native-zip-archive', () => ({ unzip: jest.fn() }));
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));
jest.mock('@react-native-ml-kit/text-recognition', () => ({
  __esModule: true,
  default: { recognize: jest.fn() },
}));
jest.mock('react-native-vision-camera', () => ({
  Camera: () => null,
  useCameraDevice: () => undefined,
  useCameraPermission: () => ({
    hasPermission: false,
    requestPermission: jest.fn(),
  }),
}));
jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(),
  keepLocalCopy: jest.fn(),
  isErrorWithCode: e => typeof e?.code === 'string',
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  types: { pdf: 'pdf', docx: 'docx', plainText: 'txt' },
}));
