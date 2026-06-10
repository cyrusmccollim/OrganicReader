import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';
import { recognizeText } from '../services/ocr';
import { useThemedStyles } from '../ThemeContext';
import { pathToUri } from '../utils/fileUri';
import { Theme } from '../theme';
import { Cancel01Icon, Camera01Icon, FlashIcon } from 'hugeicons-react-native';

interface Props {
  onClose: () => void;
  onTextCaptured: (text: string) => void;
}

export function ScanScreen({ onClose, onTextCaptured }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const device = useCameraDevice('back');
  const { hasPermission, requestPermission } = useCameraPermission();
  const cameraRef = useRef<Camera>(null);
  const [flashOn, setFlashOn] = useState(false);
  const [processing, setProcessing] = useState(false);

  const capture = async () => {
    if (!cameraRef.current) return;
    setProcessing(true);
    try {
      const photo = await cameraRef.current.takePhoto({
        flash: flashOn ? 'on' : 'off',
      });
      const text = await recognizeText(pathToUri(photo.path));
      if (text) {
        onTextCaptured(text);
      } else {
        Alert.alert(
          'No Text Found',
          'Could not detect any text in the image. Try again with better lighting or focus.',
        );
      }
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Failed to capture or process image';
      Alert.alert('Error', message);
    } finally {
      setProcessing(false);
    }
  };

  if (!hasPermission) {
    return (
      <CameraUnavailable
        title="Camera Permission Required"
        message="Please grant camera access to scan documents."
        onClose={onClose}
        onRequestPermission={requestPermission}
      />
    );
  }
  if (!device) {
    return (
      <CameraUnavailable
        title="No Camera Found"
        message="This device does not have a camera available."
        onClose={onClose}
      />
    );
  }

  return (
    <View style={styles.fill}>
      <Camera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive
        photo
      />
      <SafeAreaView style={styles.fill}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Cancel01Icon size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Scan Document</Text>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => setFlashOn(!flashOn)}
          >
            <FlashIcon size={24} color={flashOn ? '#FFD700' : '#fff'} />
          </TouchableOpacity>
        </View>

        <View style={styles.scanArea}>
          <View style={styles.scanFrame} />
        </View>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[styles.captureBtn, processing && styles.captureBtnDisabled]}
            onPress={capture}
            disabled={processing}
          >
            {processing ? (
              <ActivityIndicator size="large" color={theme.colors.primary} />
            ) : (
              <View style={styles.captureBtnInner} />
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

function CameraUnavailable({
  title,
  message,
  onClose,
  onRequestPermission,
}: {
  title: string;
  message: string;
  onClose: () => void;
  onRequestPermission?: () => void;
}) {
  const { theme, styles } = useThemedStyles(makeStyles);
  return (
    <SafeAreaView style={styles.unavailable}>
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityLabel="Close"
          style={styles.closeBtn}
          onPress={onClose}
        >
          <Cancel01Icon size={24} color="#fff" />
        </TouchableOpacity>
      </View>
      <View style={styles.placeholder}>
        <View style={styles.cameraIconBg}>
          <Camera01Icon size={64} color={theme.colors.primary} />
        </View>
        <Text style={styles.placeholderTitle}>{title}</Text>
        <Text style={styles.placeholderText}>{message}</Text>
        {onRequestPermission && (
          <TouchableOpacity
            style={styles.permissionBtn}
            onPress={onRequestPermission}
          >
            <Text style={styles.permissionBtnText}>Grant Permission</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

function makeStyles({ colors }: Theme) {
  return StyleSheet.create({
    fill: { flex: 1 },
    unavailable: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    closeBtn: {
      width: 44,
      height: 44,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0,0,0,0.3)',
      borderRadius: 22,
    },
    title: {
      fontSize: 17,
      color: '#fff',
      fontWeight: '700',
    },
    placeholder: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    cameraIconBg: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 24,
    },
    placeholderTitle: {
      fontSize: 20,
      color: colors.textPrimary,
      fontWeight: '700',
      marginBottom: 16,
      textAlign: 'center',
    },
    placeholderText: {
      fontSize: 15,
      color: colors.textSecondary,
      lineHeight: 20,
      textAlign: 'center',
      marginBottom: 16,
    },
    permissionBtn: {
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 8,
      backgroundColor: colors.primary,
    },
    permissionBtnText: {
      fontSize: 15,
      color: colors.onPrimary,
      fontWeight: '600',
    },
    scanArea: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scanFrame: {
      width: 280,
      height: 400,
      borderWidth: 2,
      borderColor: '#fff',
      borderRadius: 12,
      backgroundColor: 'transparent',
    },
    bottomBar: {
      paddingVertical: 24,
      alignItems: 'center',
    },
    captureBtn: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: 'rgba(255,255,255,0.3)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    captureBtnDisabled: {
      opacity: 0.6,
    },
    captureBtnInner: {
      width: 60,
      height: 60,
      borderRadius: 30,
      borderWidth: 4,
      borderColor: colors.primary,
      backgroundColor: '#fff',
    },
  });
}
