// app/_layout.tsx
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen 
          name="index" 
          options={{ 
            title: 'Location Tracker',
            headerStyle: { backgroundColor: '#4CAF50' },
            headerTintColor: '#fff' 
          }} 
        />
        <Stack.Screen 
          name="tracking" 
          options={{ 
            title: 'Live Tracking',
            headerStyle: { backgroundColor: '#4CAF50' },
            headerTintColor: '#fff' 
          }} 
        />
        <Stack.Screen 
          name="history" 
          options={{ 
            title: 'Location History',
            headerStyle: { backgroundColor: '#4CAF50' },
            headerTintColor: '#fff' 
          }} 
        />
      </Stack>
    </>
  );
}