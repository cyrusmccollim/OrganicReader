import React from 'react';
import { Animated, Dimensions, StyleSheet, Text } from 'react-native';
import { ReactTestRenderer, act, create } from 'react-test-renderer';
import { BottomSheet } from '../src/components/BottomSheet';
import { Dialog } from '../src/components/Dialog';
import { PopupSurface } from '../src/components/PopupSurface';
import { ThemeProvider } from '../src/ThemeContext';

const LIMIT = Dimensions.get('window').height * 0.6;

let renderer: ReactTestRenderer | undefined;
async function render(element: React.ReactElement) {
  const tree = <ThemeProvider>{element}</ThemeProvider>;
  await act(async () => {
    if (renderer) renderer.update(tree);
    else renderer = create(tree);
  });
}

const surface = () =>
  renderer!.root.findByType(PopupSurface).findByType(Animated.View);
const size = () => {
  const { height, maxHeight } = StyleSheet.flatten(surface().props.style);
  return { height, maxHeight };
};
const layOut = (height: number) =>
  act(async () =>
    surface().props.onLayout({ nativeEvent: { layout: { height } } }),
  );

const sheet = (content: string, props = {}) => (
  <BottomSheet visible onClose={() => {}} {...props}>
    <Text>{content}</Text>
  </BottomSheet>
);

afterEach(async () => {
  await act(async () => renderer?.unmount());
  renderer = undefined;
});

it('keeps a sheet at its opening height until it is reopened', async () => {
  await render(sheet('long'));
  expect(size()).toEqual({ height: undefined, maxHeight: LIMIT });
  await layOut(300);
  await render(sheet('short'));
  await layOut(200);
  expect(size()).toEqual({ height: 300, maxHeight: LIMIT });

  await render(sheet('short', { visible: false }));
  await render(sheet('short'));
  await layOut(200);
  expect(size().height).toBe(200);
});

it('opens a filling sheet at the full height allowed', async () => {
  await render(sheet('voices', { fill: true }));
  expect(size()).toEqual({ height: LIMIT, maxHeight: LIMIT });
});

it('limits dialogs too', async () => {
  await render(
    <Dialog
      visible
      title="Delete?"
      confirmLabel="Delete"
      onConfirm={() => {}}
      onClose={() => {}}
    />,
  );
  await layOut(180);
  expect(size()).toEqual({ height: 180, maxHeight: LIMIT });
});
