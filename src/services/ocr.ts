import MlKitTextRecognition from '@react-native-ml-kit/text-recognition';
import { launchImageLibrary } from 'react-native-image-picker';

/** Text found in an image; empty when there is none. */
export async function recognizeText(imageUri: string): Promise<string> {
  const { blocks } = await MlKitTextRecognition.recognize(imageUri);
  return blocks
    .map(block => block.text)
    .join('\n')
    .trim();
}

/** Lets the user pick a photo and reads its text. Null when they cancel. */
export async function pickPhotoText(): Promise<string | null> {
  const { assets, errorCode, errorMessage } = await launchImageLibrary({
    mediaType: 'photo',
    quality: 1,
    selectionLimit: 1,
  });
  if (errorCode) throw new Error(errorMessage ?? 'Could not open photos');

  const uri = assets?.[0]?.uri;
  return uri ? recognizeText(uri) : null;
}
