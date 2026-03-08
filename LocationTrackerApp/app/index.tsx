// app/index.tsx - WITH REAL BACKEND LOGIN
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  ScrollView
} from 'react-native';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import axios from 'axios';

// CHANGE THIS TO YOUR BACKEND IP
const API_URL = 'http://192.168.29.154:5000'; // Your computer's IP

export default function HomeScreen() {
  // ========== LOGIN STATE ==========
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // ========== APP STATE ==========
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [deviceId, setDeviceId] = useState('');
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    checkLoginStatus();
    initializeApp();
  }, []);

  // ========== CHECK SAVED LOGIN ==========
  const checkLoginStatus = async () => {
    try {
      const savedUser = await AsyncStorage.getItem('user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
        setIsLoggedIn(true);
      }
    } catch (error) {
      console.error('Error checking login:', error);
    } finally {
      setInitializing(false);
    }
  };

  // ========== LOGIN WITH BACKEND ==========
  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/test/login`, {
        username: username,
        password: password
      });

      if (response.data.success) {
        await AsyncStorage.setItem('user', JSON.stringify(response.data.data));
        setUser(response.data.data);
        setIsLoggedIn(true);
        Alert.alert('Success', `Welcome ${response.data.data.name}!`);
      } else {
        Alert.alert('Login Failed', response.data.message);
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Error', 'Could not connect to server');
    } finally {
      setLoading(false);
    }
  };

  // ===== REPLACE handleRegister FUNCTION (around line 100) =====
  const handleRegister = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/test/register`, {
        name: username,
        phone: '',
        email: '',
        password: password
      });

      if (response.data.success) {
        Alert.alert('Success', 'Registration successful! Please login.');
        setPassword('');
      } else {
        Alert.alert('Registration Failed', response.data.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Could not connect to server');
    } finally {
      setLoading(false);
    }
  };

  // ========== LOGOUT ==========
  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          onPress: async () => {
            await AsyncStorage.removeItem('user');
            setIsLoggedIn(false);
            setUser(null);
            setUsername('');
            setPassword('');
          }
        }
      ]
    );
  };

  // ========== TEST DATABASE CONNECTION ==========
  const testConnection = async () => {
    try {
      const response = await axios.get(`${API_URL}/test/users`);
      Alert.alert('Success', `Connected! Found ${response.data.data?.length || 0} users`);
    } catch (error) {
      Alert.alert('Error', 'Cannot connect to server');
    }
  };

  // ========== INITIALIZE APP ==========
  const initializeApp = async () => {
    await getDeviceId();
    await requestLocationPermission();
  };

  const getDeviceId = async () => {
    try {
      let id = await AsyncStorage.getItem('deviceId');
      if (!id) {
        id = 'device_' + Math.random().toString(36).substr(2, 9);
        await AsyncStorage.setItem('deviceId', id);
      }
      setDeviceId(id);
    } catch (error) {
      console.error('Error getting device ID:', error);
    }
  };

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setHasPermission(status === 'granted');
    } catch (error) {
      console.error('Error requesting permission:', error);
    }
  };

  const startTracking = () => {
    if (hasPermission) {
      router.push('/tracking');
    } else {
      Alert.alert('Permission Denied', 'Please grant location permission first');
    }
  };

  const viewHistory = () => {
    router.push('/history');
  };

  if (initializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // ========== RENDER LOGIN SCREEN ==========
  if (!isLoggedIn) {
    return (
      <ScrollView contentContainerStyle={styles.loginContainer}>
        <View style={styles.logoContainer}>
          <MaterialIcons name="location-on" size={100} color="#4CAF50" />
          <Text style={styles.appName}>Location Tracker</Text>
          <Text style={styles.tagline}>Connect to your database</Text>
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.inputContainer}>
            <MaterialIcons name="person" size={24} color="#666" />
            <TextInput
              style={styles.input}
              placeholder="Username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <MaterialIcons name="lock" size={24} color="#666" />
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[styles.loginButton, loading && styles.disabledButton]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.loginButtonText}>LOGIN</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.registerButton}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.registerButtonText}>REGISTER NEW ACCOUNT</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={testConnection} style={styles.testButton}>
            <Text style={styles.testButtonText}>Test Database Connection</Text>
          </TouchableOpacity>

          <Text style={styles.serverInfo}>
            Server: {API_URL}
          </Text>
        </View>
      </ScrollView>
    );
  }

  // ========== RENDER MAIN APP ==========
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Welcome,</Text>
          <Text style={styles.userName}>{user?.name}</Text>
          {user?.email ? <Text style={styles.userEmail}>{user.email}</Text> : null}
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <MaterialIcons name="logout" size={24} color="#f44336" />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.infoCard}>
          <MaterialIcons name="check-circle" size={24} color="#4CAF50" />
          <Text style={styles.infoText}>
            Connected to database as {user?.name}
          </Text>
        </View>

        <View style={styles.deviceContainer}>
          <MaterialIcons name="devices" size={16} color="#666" />
          <Text style={styles.deviceId}>Device: {deviceId}</Text>
        </View>

        <TouchableOpacity
          style={[styles.button, !hasPermission && styles.buttonDisabled]}
          onPress={startTracking}
          disabled={!hasPermission}
        >
          <MaterialIcons name="play-arrow" size={30} color="white" />
          <Text style={styles.buttonText}>Start Tracking</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.historyButton}
          onPress={viewHistory}
        >
          <MaterialIcons name="history" size={24} color="#4CAF50" />
          <Text style={styles.historyButtonText}>View History</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Login Styles
  loginContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 10,
  },
  tagline: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  inputGroup: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 10,
    marginBottom: 15,
    paddingHorizontal: 15,
    paddingVertical: 5,
    elevation: 2,
  },
  input: {
    flex: 1,
    paddingVertical: 15,
    paddingHorizontal: 10,
    fontSize: 16,
  },
  loginButton: {
    backgroundColor: '#4CAF50',
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  registerButton: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  registerButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  testButton: {
    padding: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  testButtonText: {
    color: '#666',
    fontSize: 14,
  },
  serverInfo: {
    textAlign: 'center',
    marginTop: 20,
    color: '#999',
    fontSize: 12,
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  // Main App Styles
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  welcomeText: {
    fontSize: 14,
    color: '#666',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  userEmail: {
    fontSize: 12,
    color: '#999',
  },
  logoutButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#e8f5e8',
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  infoText: {
    color: '#4CAF50',
    marginLeft: 10,
    flex: 1,
  },
  deviceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  deviceId: {
    fontSize: 14,
    color: '#666',
    marginLeft: 6,
  },
  button: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
    width: '100%',
    marginBottom: 15,
  },
  buttonDisabled: {
    backgroundColor: '#cccccc',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#4CAF50',
    width: '100%',
  },
  historyButtonText: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
});