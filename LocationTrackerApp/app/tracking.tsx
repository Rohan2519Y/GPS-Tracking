// app/tracking.tsx - Add this to send user ID with location
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView
} from 'react-native';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import axios from 'axios';
import io from 'socket.io-client';

interface LocationData {
  userId: string;
  userName: string;
  latitude: number;
  longitude: number;
  timestamp: string;
}

export default function TrackingScreen() {
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null);
  const [history, setHistory] = useState<LocationData[]>([]);
  const [user, setUser] = useState({ id: '', name: '' });

  const subscription = useRef<any>(null);
  const socket = useRef<any>(null);

  useEffect(() => {
    getUserInfo();
    connectSocket();

    // Cleanup socket on unmount
    return () => {
      if (socket.current) {
        socket.current.disconnect();
      }
    };
  }, []);

  // ✅ FIXED: Send BOTH userId AND userName
  useEffect(() => {
    if (socket.current && user.id && user.name) {
      console.log('📱 Registering user with socket:', { id: user.id, name: user.name });
      socket.current.emit('user-tracking', user.id, user.name); // Send both!
    }
  }, [user.id, user.name]);

  const connectSocket = () => {
    socket.current = io('http://192.168.29.154:5000');

    socket.current.on('connect', () => {
      console.log('✅ Socket connected');
      // Register again if user data is already available
      if (user.id && user.name) {
        socket.current.emit('user-tracking', user.id, user.name);
      }
    });

    socket.current.on('disconnect', () => {
      console.log('❌ Socket disconnected');
    });
  };

  const getUserInfo = async () => {
    try {
      const savedUser = await AsyncStorage.getItem('user');
      if (savedUser) {
        const userData = JSON.parse(savedUser);
        setUser({ id: userData.id, name: userData.name });
      }
    } catch (error) {
      console.error('Error getting user:', error);
    }
  };

  const startTracking = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied');
        return;
      }

      setIsTracking(true);
      subscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        (location) => {
          const data: LocationData = {
            userId: user.id,
            userName: user.name,
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            timestamp: new Date().toISOString()
          };
          setCurrentLocation(data);
          setHistory(prev => [data, ...prev].slice(0, 10));

          // Send to server
          sendToServer(data);
        }
      );
    } catch (error) {
      console.error(error);
    }
  };

  const sendToServer = async (location: LocationData) => {
    try {
      await axios.post('http://192.168.29.154:5000/api/location/post_location', {
        userId: location.userId,
        name: location.userName,
        latitude: location.latitude,
        longitude: location.longitude,
        timestamp: location.timestamp
      });
    } catch (error) {
      console.log('Send error:', error);
    }
  };

  const stopTracking = () => {
    if (subscription.current) {
      subscription.current.remove();
    }

    // ✅ ADD THIS - Send manual offline event
    if (socket.current && user.id && user.name) {
      console.log('📱 Manual stop tracking - sending offline');
      socket.current.emit('user-stopped-tracking', {
        userId: user.id,
        name: user.name,
        timestamp: new Date().toISOString()
      });
    }

    setIsTracking(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Tracking</Text>
        <Text style={styles.userName}>{user.name}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>📍 Current Location</Text>
        {currentLocation ? (
          <>
            <Text style={styles.coord}>Lat: {currentLocation.latitude.toFixed(6)}</Text>
            <Text style={styles.coord}>Lng: {currentLocation.longitude.toFixed(6)}</Text>
            <Text style={styles.time}>{new Date(currentLocation.timestamp).toLocaleTimeString()}</Text>
          </>
        ) : (
          <Text style={styles.noLocation}>No location yet</Text>
        )}
      </View>

      <TouchableOpacity
        style={[styles.button, isTracking ? styles.stopButton : styles.startButton]}
        onPress={isTracking ? stopTracking : startTracking}
      >
        <Text style={styles.buttonText}>
          {isTracking ? '⏹ STOP TRACKING' : '▶ START TRACKING'}
        </Text>
      </TouchableOpacity>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>📋 Recent ({history.length})</Text>
        <ScrollView>
          {history.map((loc, i) => (
            <View key={i} style={styles.historyItem}>
              <Text>{loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}</Text>
              <Text style={styles.historyTime}>{new Date(loc.timestamp).toLocaleTimeString()}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 10,
  },
  title: { fontSize: 20, fontWeight: 'bold' },
  userName: { color: '#4CAF50', fontWeight: '600' },
  card: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 10,
    marginBottom: 20,
    elevation: 3,
  },
  cardTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
  coord: { fontSize: 16, color: '#333', marginVertical: 2 },
  time: { fontSize: 12, color: '#999', marginTop: 5 },
  noLocation: { color: '#999', textAlign: 'center', padding: 20 },
  button: {
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 3,
  },
  startButton: { backgroundColor: '#4CAF50' },
  stopButton: { backgroundColor: '#f44336' },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  historyItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  historyTime: { color: '#999', fontSize: 11 },
});