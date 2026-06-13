import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { SettingsSection, SwitchRow } from '../../components/SettingsList';
import { useReaderSettings } from '../../context/ReaderSettingsContext';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function AutoSkipSheet({ visible, onClose }: Props) {
  const { styles } = useThemedStyles(makeStyles);
  const { autoSkip, updateAutoSkip } = useReaderSettings();

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Auto-skip">
      <Text style={styles.hint}>
        What the voice leaves out. Changes apply the next time you open a
        document.
      </Text>
      <SettingsSection inset>
        <SwitchRow
          label="Headers and footers"
          value={autoSkip.headers}
          onChange={on => updateAutoSkip({ headers: on, footers: on })}
        />
        <SwitchRow
          label="Citations, like [1] or (Smith, 2020)"
          value={autoSkip.citations}
          onChange={citations => updateAutoSkip({ citations })}
        />
        <SwitchRow
          label="Text in (parentheses)"
          value={autoSkip.parentheses}
          onChange={parentheses => updateAutoSkip({ parentheses })}
        />
        <SwitchRow
          label="Text in [brackets]"
          value={autoSkip.brackets}
          onChange={brackets => updateAutoSkip({ brackets })}
        />
        <SwitchRow
          label="Text in {braces}"
          value={autoSkip.braces}
          onChange={braces => updateAutoSkip({ braces })}
        />
        <SwitchRow
          label="Web links"
          value={autoSkip.urls}
          onChange={urls => updateAutoSkip({ urls })}
        />
      </SettingsSection>
    </BottomSheet>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    hint: {
      fontSize: 13,
      lineHeight: 19,
      marginBottom: spacing.lg,
      color: colors.textSecondary,
    },
  });
