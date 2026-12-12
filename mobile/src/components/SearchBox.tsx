import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
} from 'react-native';

interface SearchBoxProps {
  destination: string;
  onDestinationChange: (value: string) => void;
  onSearch: () => void;
  distance: number | null;
}

export default function SearchBox({
  destination,
  onDestinationChange,
  onSearch,
  distance,
}: SearchBoxProps) {
  return (
    <View style={styles.searchBox}>
      <View style={styles.searchRow}>
        <View style={styles.startDot} />
        <Text style={styles.searchText}>Mevcut konumum</Text>
      </View>

      {distance !== null && (
        <Text style={styles.distanceText}>
          Hedefe kuş uçuşu mesafe: {distance.toFixed(2)} km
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
          onChangeText={onDestinationChange}
          returnKeyType="search"
          onSubmitEditing={onSearch}
        />
      </View>

      <Pressable style={styles.searchButton} onPress={onSearch}>
        <Text style={styles.searchButtonText}>Hedefi ara</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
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