import { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';

import MapView, {
  Marker,
  PROVIDER_DEFAULT,
  Polyline,
} from 'react-native-maps';

import type { Coordinate } from '../types/location';

interface MapComponentProps {
  currentLocation: Coordinate;
  destinationCoordinate: Coordinate | null;
  onDestinationSelect: (coordinate: Coordinate) => void;
  routeCoordinates: Coordinate[];
}

export default function MapComponent({
  currentLocation,
  destinationCoordinate,
  onDestinationSelect,
  routeCoordinates,
}: MapComponentProps) {

  const [mapType, setMapType] =
    useState<'standard' | 'satellite'>('standard');

  const mapRef = useRef<MapView>(null);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (mapReady && routeCoordinates.length > 1) {
      mapRef.current?.fitToCoordinates(routeCoordinates, {
        edgePadding: {
          top: 80,
          right: 50,
          bottom: 80,
          left: 50,
        },
        animated: true,
      });
    }
  }, [routeCoordinates, mapReady]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={styles.map}
        mapType={mapType}
        onMapReady={() => setMapReady(true)}
        initialRegion={{
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        onPress={(event) => {
          onDestinationSelect(event.nativeEvent.coordinate);
        }}
        showsUserLocation
        showsMyLocationButton
      >
        <Marker
          coordinate={currentLocation}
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

        {routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#167D68"
            strokeWidth={5}
          />
        )}
      </MapView>

      <Pressable
        style={styles.mapTypeButton}
        onPress={() =>
          setMapType(
            mapType === 'standard'
              ? 'satellite'
              : 'standard'
          )
        }
      >
        <Text style={styles.mapTypeButtonText}>
          {mapType === 'standard'
            ? 'Uydu Görünümü'
            : 'Normal Harita'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  map: {
    flex: 1,
  },

  mapTypeButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E1E8E4',
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  mapTypeButtonText: {
    color: '#176B58',
    fontSize: 13,
    fontWeight: '600',
  },
});