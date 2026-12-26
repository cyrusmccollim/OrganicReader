module.exports = {
  preset: 'react-native',
  // The preset defaults to iOS, which this app doesn't support.
  haste: {
    defaultPlatform: 'android',
    platforms: ['android', 'native'],
  },
  // These are published as ES modules, which Jest can't load as they are.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|n2words)/)',
  ],
  setupFiles: ['<rootDir>/jest.setup.js'],
  testMatch: ['<rootDir>/__tests__/**/*.test.{ts,tsx}'],
};
