import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import DashboardScreen from '../screens/DashboardScreen';
import GlucoseScreen from '../screens/GlucoseScreen';
import MealsScreen from '../screens/MealsScreen';
import MedicationsScreen from '../screens/MedicationsScreen';
import MoreScreen from '../screens/MoreScreen';
import ActivitiesScreen from '../screens/ActivitiesScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ReportsScreen from '../screens/ReportsScreen';

export type MainTabParamList = {
  Dashboard: undefined;
  Glucose: undefined;
  Meals: undefined;
  Medications: undefined;
  More: undefined;
};

export type MainStackParamList = {
  Tabs: undefined;
  Activities: undefined;
  Notifications: undefined;
  Profile: undefined;
  Settings: undefined;
  Reports: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<MainStackParamList>();

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#f3f4f6',
          paddingBottom: 5,
          height: 60,
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Dashboard: 'home-outline',
            Glucose: 'water-outline',
            Meals: 'restaurant-outline',
            Medications: 'medical-outline',
            More: 'ellipsis-horizontal-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Glucose" component={GlucoseScreen} />
      <Tab.Screen name="Meals" component={MealsScreen} />
      <Tab.Screen name="Medications" component={MedicationsScreen} />
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
}

export default function MainNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={TabNavigator} options={{ headerShown: false }} />
      <Stack.Screen name="Activities" component={ActivitiesScreen} options={{ title: 'Activities' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen name="Reports" component={ReportsScreen} options={{ title: 'Health Reports' }} />
    </Stack.Navigator>
  );
}
