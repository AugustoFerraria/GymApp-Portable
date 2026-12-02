import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../theme/ThemeContext';

const ScreenBackground = ({ children }) => {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.background, { backgroundColor: colors.background }]}>{children}</View>
  );
};

const styles = StyleSheet.create({
  background: {
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
});

export default ScreenBackground;
