import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as api from '../api/endpoints';
import { Badge, EmptyState } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';
import { MenuItem } from '../types';

const VEG_LABEL: Record<string, { label: string; color: string }> = {
  veg: { label: 'Veg', color: colors.success },
  non_veg: { label: 'Non-Veg', color: colors.danger },
  jain: { label: 'Jain', color: colors.warning },
};

export default function MenuScreen() {
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.getMenuItems();
      setItems(data.data || []);
    } catch (e: any) {
      Alert.alert('Could not load menu', e?.response?.data?.message || e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: spacing.lg, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<EmptyState title="No menu items yet" subtitle="Add dishes, combos, and daily specials." />}
        renderItem={({ item }) => {
          const veg = item.vegFlag ? VEG_LABEL[item.vegFlag] : null;
          return (
            <Pressable
              style={styles.card}
              onPress={() => navigation.navigate('MenuItemForm', { menuItem: item })}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.topRow}>
                  <Text style={styles.name}>{item.name}</Text>
                  {item.isDailySpecial && <Badge label="Special" color={colors.accent} />}
                </View>
                <Text style={styles.meta}>
                  ₹{item.price.toFixed(2)} • {item.preparationTimeMin} min prep
                </Text>
                <View style={styles.tagRow}>
                  {veg && <Badge label={veg.label} color={veg.color} />}
                  <Badge label={item.isAvailable ? 'Available' : 'Unavailable'} color={item.isAvailable ? colors.success : colors.textMuted} />
                </View>
              </View>
            </Pressable>
          );
        }}
      />
      <Pressable style={styles.fab} onPress={() => navigation.navigate('MenuItemForm', {})}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  tagRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  fabText: { color: colors.white, fontSize: 28, fontWeight: '700', marginTop: -2 },
});
