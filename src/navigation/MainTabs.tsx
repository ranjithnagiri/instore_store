import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/theme';

import DashboardScreen from '../screens/DashboardScreen';
import OrdersQueueScreen from '../screens/OrdersQueueScreen';
import ProductsScreen from '../screens/ProductsScreen';
import MenuScreen from '../screens/MenuScreen';
import ReportsScreen from '../screens/ReportsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import SettlementsScreen from '../screens/SettlementsScreen';

const Tab = createBottomTabNavigator();

const ICONS: Record<string, string> = {
  Dashboard: '🏠',
  Orders: '🧾',
  Catalog: '📦',
  Reports: '📊',
  Settlements: '💳',
  Settings: '⚙️',
};

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{ICONS[name] || '•'}</Text>;
}

export default function MainTabs() {
  const { store } = useAuth();
  const isFoodStall = store?.storeType === 'food_stall';

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Dashboard' }} />
      <Tab.Screen name="Orders" component={OrdersQueueScreen} options={{ title: 'Orders' }} />
      <Tab.Screen
        name="Catalog"
        component={isFoodStall ? MenuScreen : ProductsScreen}
        options={{ title: isFoodStall ? 'Menu' : 'Inventory' }}
      />
      <Tab.Screen name="Reports" component={ReportsScreen} options={{ title: 'Reports' }} />
      <Tab.Screen name="Settlements" component={SettlementsScreen} options={{ title: 'Settlements' }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
    </Tab.Navigator>
  );
}
