import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { routes } from '../../constants/routes';
import { colors } from '../../theme/tokens';

export function TopActionsBar() {
  const router = useRouter();
  return (
    <View style={styles.row}>
      <IconButton
        icon="bell-outline"
        iconColor={colors.primary}
        size={22}
        onPress={() => router.push(routes.notifications)}
        accessibilityLabel="Notifications"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
