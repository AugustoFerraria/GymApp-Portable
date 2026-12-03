import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_ROUTES } from '../../shared/navigation/routeNames';
import { typography } from '../../shared/theme/design';
import { useAppTheme } from '../../shared/theme/ThemeContext';
import ProgressStackNavigator from './ProgressStackNavigator';
import RoutinesStackNavigator from './RoutinesStackNavigator';
import { createNavigationTheme } from './navigationTheme';

const Tab = createBottomTabNavigator();

const TAB_ICONS = Object.freeze({
  [TAB_ROUTES.ROUTINES]: 'view-list-outline',
  [TAB_ROUTES.PROGRESS]: 'chart-line',
});

export default function AppNavigator() {
  const { isDark, colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const navigationTheme = useMemo(
    () => createNavigationTheme(isDark),
    [isDark]
  );

  return (
    <NavigationContainer theme={navigationTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelPosition: 'below-icon',
          tabBarLabelStyle: { ...typography.meta, fontFamily: typography.button.fontFamily },
          tabBarHideOnKeyboard: true,
          tabBarStyle: [styles.bar, { height: 62 + insets.bottom, backgroundColor: colors.navigation, borderTopColor: colors.border }],
          tabBarIcon: ({ color, focused }) => (
            <View style={styles.icon}>
              {focused && <View style={[styles.indicator, { backgroundColor: colors.primary }]} />}
              <Icon name={TAB_ICONS[route.name]} color={color} size={22} accessible={false} />
            </View>
          ),
        })}
      >
        <Tab.Screen
          name={TAB_ROUTES.ROUTINES}
          component={RoutinesStackNavigator}
          options={{ title: 'Rutinas' }}
        />
        <Tab.Screen
          name={TAB_ROUTES.PROGRESS}
          component={ProgressStackNavigator}
          options={{ title: 'Progreso' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  bar: { elevation: 0, paddingTop: 5, borderTopWidth: 1 },
  icon: { width: 26, height: 26, justifyContent: 'center', alignItems: 'center' },
  indicator: { position: 'absolute', top: -7, width: 24, height: 2, borderRadius: 1 },
});
