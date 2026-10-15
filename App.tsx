import { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  TextInput,
  Pressable,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import MapView, {
  Marker,
  PROVIDER_DEFAULT,
  Polyline,
} from 'react-native-maps';
import * as Location from 'expo-location';

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const toRadians = (degree: number) => (degree * Math.PI) / 180;
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function App() {
  const [location, setLocation] =
    useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [destination, setDestination] = useState('');
  const [destinationCoordinate, setDestinationCoordinate] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  useEffect(() => {
    async function getLocation() {
      try {
        const { status } =
          await Location.requestForegroundPermissionsAsync();

        if (status !== 'granted') {
          setError('Konum izni verilmedi.');
          return;
        }

        const currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(currentLocation);
      } catch {
        setError('Konum alınamadı. GPS ayarlarını kontrol et.');
      } finally {
        setLoading(false);
      }
    }

    getLocation();
  }, []);

  async function searchDestination() {
    const query = destination.trim();

    if (!query) {
      Alert.alert('Hedef gerekli', 'Lütfen gitmek istediğin yeri yaz.');
      return;
    }

    try {
      setLoading(true);

      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(
        query
      )}`;

      const response = await fetch(url, {
        headers: {
          'Accept-Language': 'tr',
        },
      });

      if (!response.ok) {
        throw new Error('Arama servisine ulaşılamadı.');
      }

      const results = await response.json();

      if (results.length === 0) {
        Alert.alert('Sonuç bulunamadı', 'Başka bir adres deneyebilirsin.');
        return;
      }

      const result = results[0];

      setDestinationCoordinate({
        latitude: Number(result.lat),
        longitude: Number(result.lon),
      });
    } catch {
      Alert.alert('Arama hatası', 'Bağlantını kontrol edip tekrar dene.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.title}>Güvenli Koridor</Text>
        <Text style={styles.subtitle}>
          Kendin için daha güvenli bir yol seç.
        </Text>
        <View style={styles.searchBox}>
          <View style={styles.searchRow}>
            <View style={styles.startDot} />
            <Text style={styles.searchText}>Mevcut konumum</Text>
          </View>

          {destinationCoordinate && location && (
            <Text style={styles.distanceText}>
              Hedefe kuş uçuşu mesafe:{' '}
              {calculateDistance(
                location.coords.latitude,
                location.coords.longitude,
                destinationCoordinate.latitude,
                destinationCoordinate.longitude
              ).toFixed(2)}{' '}
              km
            </Text>
          )}

          <View style={styles.separator} />

          <View style={styles.searchRow}>
            <View style={styles.destinationDot} />
            <TextInput
              style={styles.searchPlaceholder}
              placeholder="Nereye gitmek istiyorsun?"
              placeholderTextColor="#7A8580"
              value={destination}
              onChangeText={setDestination}
              returnKeyType="search"
              onSubmitEditing={searchDestination}
            />
          </View>

          <Pressable style={styles.searchButton} onPress={searchDestination}>
            <Text style={styles.searchButtonText}>Hedefi ara</Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.message}>
          <ActivityIndicator size="large" color="#167D68" />
          <Text style={styles.messageText}>İşlem yapılıyor...</Text>
        </View>
      ) : location ? (
        <MapView
          provider={PROVIDER_DEFAULT}
          style={styles.map}
          initialRegion={{
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          onPress={(event) => {
            const coordinate = event.nativeEvent.coordinate;
            setDestinationCoordinate(coordinate);
          }}
          showsUserLocation
          showsMyLocationButton
        >
          <Marker
            coordinate={{
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            }}
            title="Konumum"
            description="Şu an bulunduğun yer"
          />
          {destinationCoordinate && (
            <Marker
              coordinate={destinationCoordinate}
              pinColor="#E59A42"
              title="Hedefim"
              description="Seçtiğin varış noktası"
            />
          )}
          {location && destinationCoordinate && (
            <Polyline
              coordinates={[
                {
                  latitude: location.coords.latitude,
                  longitude: location.coords.longitude,
                },
                destinationCoordinate,
              ]}
              strokeColor="#167D68"
              strokeWidth={4}
            />
          )}
        </MapView>
      ) : (
        <View style={styles.message}>
          <Text style={styles.messageText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F6',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 18,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#176B58',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: '#65716D',
  },
  map: {
    flex: 1,
  },
  message: {
    flex: 1,
    alignItems: 'center',
    justify: 'center',
    padding: 24,
  },
  messageText: {
    marginTop: 12,
    fontSize: 16,
    color: '#394540',
    textAlign: 'center',
  },
  searchBox: {
    marginTop: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#F5F7F6',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E1E8E4',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
  },
  startDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#167D68',
    marginRight: 12,
  },
  destinationDot: {
    width: 10,
    height: 10,
    borderRadius: 2,
    backgroundColor: '#E59A42',
    marginRight: 12,
  },
  searchText: {
    fontSize: 14,
    color: '#253B33',
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: '#253B33',
  },
  separator: {
    height: 1,
    backgroundColor: '#E1E8E4',
    marginLeft: 22,
  },
  distanceText: {
    marginVertical: 6,
    fontSize: 13,
    fontWeight: '600',
    color: '#176B58',
  },
  searchButton: {
    marginTop: 8,
    marginBottom: 8,
    backgroundColor: '#176B58',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});