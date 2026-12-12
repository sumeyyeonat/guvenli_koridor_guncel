import { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';

import { geocodeAddress } from '../services/geocodingService';
import { getCurrentLocation } from '../services/locationService';
import { getWalkingRoute } from '../services/routingService';
import type { WalkingRoute } from '../services/routingService';
import type { Coordinate } from '../types/location';

import SearchBox from '../components/SearchBox';
import MapComponent from '../components/MapComponent';

export default function HomeScreen() {
  const [location, setLocation] =
    useState<Location.LocationObject | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [destination, setDestination] = useState('');

  const [destinationCoordinate, setDestinationCoordinate] =
    useState<Coordinate | null>(null);

  const [route, setRoute] =
    useState<WalkingRoute | null>(null);

  const [routeLoading, setRouteLoading] = useState(false);

  useEffect(() => {
    async function getLocation() {
      try {
        const currentLocation = await getCurrentLocation();
        setLocation(currentLocation);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Konum alınamadı.'
        );
      } finally {
        setLoading(false);
      }
    }

    getLocation();
  }, []);

  async function selectDestination(coordinate: Coordinate) {
    if (!location || routeLoading) return;

    setDestinationCoordinate(coordinate);
    setRoute(null);
    setRouteLoading(true);

    try {
      const start = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      const walkingRoute = await getWalkingRoute(
        start,
        coordinate
      );

      setRoute(walkingRoute);
    } catch {
      Alert.alert(
        'Rota hatası',
        'Yürüme rotası hesaplanamadı. Bağlantını kontrol et.'
      );
    } finally {
      setRouteLoading(false);
    }
  }

  async function searchDestination() {
    if (loading || routeLoading) return;

    const query = destination.trim();

    if (!query) {
      Alert.alert(
        'Hedef gerekli',
        'Lütfen gitmek istediğin yeri yaz.'
      );
      return;
    }

    try {
      setLoading(true);

      const coordinate = await geocodeAddress(query);

      if (!coordinate) {
        Alert.alert(
          'Sonuç bulunamadı',
          'Başka bir adres deneyebilirsin.'
        );
        return;
      }

      await selectDestination(coordinate);
    } catch {
      Alert.alert(
        'Arama hatası',
        'Bağlantını kontrol edip tekrar dene.'
      );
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

        <SearchBox
          destination={destination}
          onDestinationChange={setDestination}
          onSearch={searchDestination}
          distance={null}
        />

        {routeLoading && (
          <View style={styles.routeLoading}>
            <ActivityIndicator
              size="small"
              color="#167D68"
            />

            <Text style={styles.routeLoadingText}>
              Yürüme rotası hesaplanıyor...
            </Text>
          </View>
        )}

        {route && (
          <View style={styles.routeInfo}>
            <Text style={styles.routeInfoText}>
              Yürüyüş mesafesi: {(route.distance / 1000).toFixed(2)} km
            </Text>

            <Text style={styles.routeInfoText}>
              Tahmini süre: {Math.ceil(route.duration / 60)} dakika
            </Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.message}>
          <ActivityIndicator
            size="large"
            color="#167D68"
          />

          <Text style={styles.messageText}>
            İşlem yapılıyor...
          </Text>
        </View>
      ) : location ? (
        <MapComponent
          currentLocation={{
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          }}
          destinationCoordinate={destinationCoordinate}
          onDestinationSelect={selectDestination}
          routeCoordinates={route?.coordinates ?? []}
        />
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

  message: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  messageText: {
    marginTop: 12,
    fontSize: 16,
    color: '#394540',
    textAlign: 'center',
  },

  routeLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },

  routeLoadingText: {
    fontSize: 13,
    color: '#65716D',
  },

  routeInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#EAF5EF',
    borderRadius: 10,
    gap: 6,
  },

  routeInfoText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#176B58',
  },
});