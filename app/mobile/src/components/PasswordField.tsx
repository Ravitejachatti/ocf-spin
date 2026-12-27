import { useState, type ComponentProps } from 'react';
import { TextInput } from 'react-native-paper';

type Props = Omit<ComponentProps<typeof TextInput>, 'secureTextEntry' | 'right'>;

// Aadhaar-style password input with an eye button to show or hide characters.
export function PasswordField(props: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <TextInput
      {...props}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      right={
        <TextInput.Icon
          icon={visible ? 'eye-off-outline' : 'eye-outline'}
          onPress={() => setVisible((v) => !v)}
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        />
      }
    />
  );
}
