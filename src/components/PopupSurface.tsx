import React, { useState } from 'react';
import { Animated, useWindowDimensions } from 'react-native';

const MAX_SCREEN_FRACTION = 0.6;

interface Props extends React.ComponentProps<typeof Animated.View> {
  /** Take all the height allowed, instead of what the content needs on opening. */
  fill?: boolean;
}

/**
 * The box of a popup: never taller than 60% of the screen, and as tall as when
 * it opened for as long as it stays mounted, whatever happens to its content.
 */
export function PopupSurface({ fill = false, style, ...props }: Props) {
  // In points rather than '60%', which the keyboard would shrink on Android.
  const maxHeight = useWindowDimensions().height * MAX_SCREEN_FRACTION;
  const [openingHeight, setOpeningHeight] = useState<number>();

  return (
    <Animated.View
      {...props}
      style={[style, { maxHeight, height: fill ? maxHeight : openingHeight }]}
      onLayout={({ nativeEvent: { layout } }) =>
        setOpeningHeight(height => height ?? layout.height)
      }
      // Claim taps so they don't reach the backdrop and close the popup.
      onStartShouldSetResponder={() => true}
    />
  );
}
