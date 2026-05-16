/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// hugeicons-react-native spreads a "key" prop into JSX for every icon it draws,
// which would otherwise bury every other message in the console.
const originalError = console.error;
console.error = (...args) => {
  const isIconKeyWarning =
    typeof args[0] === 'string' &&
    args[0].includes(
      'A props object containing a "key" prop is being spread into JSX',
    );
  if (!isIconKeyWarning) originalError(...args);
};

AppRegistry.registerComponent(appName, () => App);
