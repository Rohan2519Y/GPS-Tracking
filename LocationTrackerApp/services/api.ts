// services/api.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// Replace with your computer's IP
const BASE_URL = 'http://192.168.1.100:3001';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

export const saveLocation = async (location: any) => {
  try {
    const deviceId = await AsyncStorage.getItem('deviceId');
    const response = await api.post('/api/location', {
      ...location,
      deviceId
    });
    return response.data;
  } catch (error) {
    console.error('Error saving location:', error);
    throw error;
  }
};

export const getLocations = async () => {
  try {
    const response = await api.get('/api/locations');
    return response.data;
  } catch (error) {
    console.error('Error getting locations:', error);
    throw error;
  }
};