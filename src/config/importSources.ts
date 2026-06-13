import {
  Camera01Icon,
  Edit02Icon,
  Folder01Icon,
  Image01Icon,
  Link02Icon,
} from 'hugeicons-react-native';
import type { Icon } from '../components/icon';

export type ImportSource = 'files' | 'text' | 'link' | 'photos' | 'scan';

export const IMPORT_SOURCES: {
  id: ImportSource;
  label: string;
  shortLabel: string;
  Icon: Icon;
}[] = [
  {
    id: 'files',
    label: 'Choose a file',
    shortLabel: 'Files',
    Icon: Folder01Icon,
  },
  {
    id: 'text',
    label: 'Type or paste text',
    shortLabel: 'Type',
    Icon: Edit02Icon,
  },
  { id: 'link', label: 'Paste a link', shortLabel: 'Link', Icon: Link02Icon },
  {
    id: 'photos',
    label: 'Read text from a photo',
    shortLabel: 'Photos',
    Icon: Image01Icon,
  },
  {
    id: 'scan',
    label: 'Scan with the camera',
    shortLabel: 'Scan',
    Icon: Camera01Icon,
  },
];
