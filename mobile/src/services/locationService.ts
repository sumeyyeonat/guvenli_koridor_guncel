import * as Location from 'expo-location';

export async function getCurrentLocation() {
  const { status } =
    await Location.requestForegroundPermissionsAsync();

  if (status !== 'granted') {
    throw new Error('Konum izni verilmedi.');
  }

  try {
    return await Location.getCurrentPositionAsync({});
  } catch {
    throw new Error('Konum alınamadı. GPS ayarlarını kontrol et.');
  }
}