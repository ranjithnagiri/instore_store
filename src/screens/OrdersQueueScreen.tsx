import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View, Pressable } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as api from '../api/endpoints';
import { Badge, EmptyState } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';
import { StoreOrderQueueRow } from '../types';

const FILTERS: { label: string; statuses: string[] | null }[] = [
  { label: 'All', statuses: null },
  { label: 'New', statuses: ['New'] },
  { label: 'Active', statuses: ['Accepted', 'Preparing', 'Packed', 'Out for Delivery'] },
  { label: 'Delivered', statuses: ['Delivered'] },
];

export default function OrdersQueueScreen() {
  const navigation = useNavigation<any>();
  const [orders, setOrders] = useState<StoreOrderQueueRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filterIdx, setFilterIdx] = useState(0);

  const load = useCallback(async () => {
    try {
      const { data } = await api.getOrderQueue();
      setOrders(data.data || []);
    } catch {
      // handled by pull-to-refresh affordance; avoid noisy alerts on background polling
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      // Lightweight polling as a fallback to push notifications for near real-time order alerts.
      const interval = setInterval(load, 15000);
      return () => clearInterval(interval);
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const filtered = orders.filter((o) => {
    const statuses = FILTERS[filterIdx].statuses;
    return !statuses || statuses.includes(o.status);
  });

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {FILTERS.map((f, idx) => (
          <Pressable
            key={f.label}
            onPress={() => setFilterIdx(idx)}
            style={[styles.filterChip, filterIdx === idx && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filterIdx === idx && styles.filterTextActive]}>{f.label}</Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.orderId)}
        contentContainerStyle={{ padding: spacing.lg, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<EmptyState title="No orders here" subtitle="Pull down to refresh." />}
        renderItem={({ item }) => (
          <Pressable
            style={styles.orderCard}
            onPress={() => navigation.navigate('OrderDetail', { order: item })}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.orderTopRow}>
                <Text style={styles.orderNumber}>#{item.orderNumber}</Text>
                <Badge label={item.status} />
              </View>
              <Text style={styles.orderMeta}>
                {item.residentName || 'Resident'} • {item.blockName ? `${item.blockName} ` : ''}
                {item.flatNumber || ''}
              </Text>
              <View style={styles.orderBottomRow}>
                <Text style={styles.orderAmount}>₹{item.totalAmount.toFixed(2)}</Text>
                <Text style={styles.orderPayment}>{item.paymentMode.toUpperCase()}</Text>
                <Text style={styles.orderTime}>{item.minutesSincePlaced}m ago</Text>
              </View>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  filterChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  filterTextActive: { color: colors.white },
  orderCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  orderTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNumber: { fontSize: 15, fontWeight: '700', color: colors.text },
  orderMeta: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  orderBottomRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, gap: spacing.md },
  orderAmount: { fontSize: 14, fontWeight: '700', color: colors.text },
  orderPayment: { fontSize: 11, fontWeight: '700', color: colors.primary },
  orderTime: { fontSize: 11, color: colors.textMuted, marginLeft: 'auto' },
});
