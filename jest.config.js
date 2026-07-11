module.exports = {
  preset: 'react-native',
  // The preset defaults to iOS, which this app doesn't support.
  haste: {
    defaultPlatform: 'android',
    platforms: ['android', 'native'],
  },
  setupFiles: ['<rootDir>/jest.setup.js'],
  testMatch: ['<rootDir>/__tests__/**/*.test.{ts,tsx}'],
};
