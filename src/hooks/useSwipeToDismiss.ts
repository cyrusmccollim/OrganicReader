import { useRef } from 'react';
import { Animated, PanResponder } from 'react-native';
import { useLatest } from './useLatest';

const DISMISS_THRESHOLD = 100;
const OFFSCREEN_Y = 700;

/** Drag-down-to-close. Apply `translateY` to the sheet and spread `panHandlers`. */
export function useSwipeToDismiss(onDismiss: () => void) {
  const latestOnDismiss = useLatest(onDismiss);
  const translateY = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      // Taps, and scrolling in child views, take precedence over dragging.
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 3,
      onPanResponderTerminationRequest: () => true,
      onShouldBlockNativeResponder: () => false,
      onPanResponderMove: (_, { dy }) => translateY.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_, { dy }) =>
        dy > DISMISS_THRESHOLD ? slideAway() : springBack(),
      onPanResponderTerminate: () => springBack(),
    }),
  ).current;

  function springBack() {
    Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
  }

  function slideAway() {
    Animated.timing(translateY, {
      toValue: OFFSCREEN_Y,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      latestOnDismiss.current();
      // Reset for the next opening, once the modal has actually been hidden.
      setTimeout(() => translateY.setValue(0), 50);
    });
  }

  return { translateY, panHandlers: panResponder.panHandlers };
}
