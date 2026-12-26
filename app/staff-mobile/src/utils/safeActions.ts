import { Alert, Linking, Platform, Share } from 'react-native';

export async function safeOpenUrl(url: string | null | undefined, onError?: (message: string) => void): Promise<void> {
  if (!url) return;
  try {
    await Linking.openURL(url);
  } catch {
    const msg = 'Could not open this link on this device.';
    if (onError) onError(msg);
    else if (Platform.OS === 'web') globalThis.alert?.(msg);
    else Alert.alert('Unable to open link', msg);
  }
}

export async function safeShare(message: string, onError?: (message: string) => void): Promise<void> {
  try {
    await Share.share({ message });
  } catch {
    if (Platform.OS === 'web' && typeof globalThis.navigator?.clipboard?.writeText === 'function') {
      try {
        await globalThis.navigator.clipboard.writeText(message);
        globalThis.alert?.('Receipt summary copied to clipboard.');
        return;
      } catch {
        // fall through to error message
      }
    }
    const msg = 'Could not share on this device.';
    if (onError) onError(msg);
    else if (Platform.OS === 'web') globalThis.alert?.(msg);
    else Alert.alert('Share unavailable', msg);
  }
}

export function confirmAction(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
): void {
  if (Platform.OS === 'web') {
    const ok = typeof globalThis.confirm === 'function' ? globalThis.confirm(`${title}\n\n${message}`) : true;
    if (ok) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
