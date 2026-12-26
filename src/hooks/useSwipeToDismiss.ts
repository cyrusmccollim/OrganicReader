import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, PanResponder } from 'react-native';
import { useLatest } from './useLatest';

const DISMISS_THRESHOLD = 100;
const OPEN_MS = 280;
const CLOSE_MS = 200;
const offscreenY = () => Dimensions.get('window').height;

/** Slides up on mounting, and drags down to close. Apply `translateY` to the sheet and spread `panHandlers`. */
export function useSwipeToDismiss(onDismiss: () => void) {
  const latestOnDismiss = useLatest(onDismiss);
  const translateY = useRef(new Animated.Value(offscreenY())).current;

  useEffect(() => {
    Animated.timing(translateY, {
      toValue: 0,
      duration: OPEN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [translateY]);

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
      toValue: offscreenY(),
      duration: CLOSE_MS,
      useNativeDriver: true,
    }).start(() => latestOnDismiss.current());
  }

  return { translateY, panHandlers: panResponder.panHandlers };
}
