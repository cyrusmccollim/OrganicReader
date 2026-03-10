import { useRef } from 'react';
import { PanResponder, View } from 'react-native';
import { clamp } from '../utils/clamp';
import { useLatest } from './useLatest';

interface TrackGestureHandlers {
  /** Called on touch and on every move, with the touched fraction (0–1). */
  onDrag: (fraction: number) => void;
  onRelease?: (fraction: number) => void;
}

/** Touch handling for a horizontal slider. Spread the result onto its track. */
export function useTrackGesture(handlers: TrackGestureHandlers) {
  const latest = useLatest(handlers);
  const trackRef = useRef<View>(null);
  // In window coordinates, like the touches it is compared with.
  const track = useRef({ x: 0, width: 0 });

  const measureTrack = () =>
    trackRef.current?.measureInWindow((x, _y, width) => {
      track.current = { x, width };
    });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: evt => report('onDrag', evt.nativeEvent.pageX),
      onPanResponderMove: evt => report('onDrag', evt.nativeEvent.pageX),
      onPanResponderRelease: evt => report('onRelease', evt.nativeEvent.pageX),
    }),
  ).current;

  function report(event: keyof TrackGestureHandlers, pageX: number) {
    const { x, width } = track.current;
    if (width > 0) latest.current[event]?.(clamp((pageX - x) / width, 0, 1));
  }

  return {
    ref: trackRef,
    onLayout: measureTrack,
    ...panResponder.panHandlers,
  };
}
