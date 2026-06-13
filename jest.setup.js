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
    readDir: jest.fn(async path =>
      [...files.keys()].filter(file => file.startsWith(`${path}/`)),
    ),
    readFile: jest.fn(async path => read(path)),
    read: jest.fn(async path => read(path)),
    stat: jest.fn(async path => ({ size: read(path).length })),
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
      if (!files.delete(path)) throw new Error(`ENOENT: ${path}`);
    }),
    downloadFile: jest.fn(),
    stopDownload: jest.fn(),
  };
});

jest.mock('react-native-sherpa-onnx-offline-tts', () => ({
  __esModule: true,
  default: { initialize: jest.fn(async () => {}), generateAndSave: jest.fn() },
}));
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
