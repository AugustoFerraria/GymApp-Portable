import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import ManageProgressScreen from '../../features/progress/screens/ManageProgressScreen';
import ProgressScreen from '../../features/progress/screens/ProgressScreen';
import { PROGRESS_ROUTES } from '../../shared/navigation/routeNames';
import { typography } from '../../shared/theme/design';
import { useAppTheme } from '../../shared/theme/ThemeContext';

const Stack = createStackNavigator();

export default function ProgressStackNavigator() {
  const { isDark, colors } = useAppTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen
        name={PROGRESS_ROUTES.HOME}
        component={ProgressScreen}
      />
      <Stack.Screen
        name={PROGRESS_ROUTES.MANAGE}
        component={ManageProgressScreen}
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: isDark ? colors.background : colors.primary },
          headerShadowVisible: false,
          headerTintColor: colors.text,
          headerTitleStyle: { ...typography.title, fontSize: 25, lineHeight: 30 },
          title: 'Gestionar progreso',
        }}
      />
    </Stack.Navigator>
  );
}
