import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as api from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { Card, EmptyState, SectionLabel } from '../components/UI';
import { colors, radius, spacing, statusColor } from '../theme/theme';
import { LowStockRow, StoreOrderQueueRow, OrderStatus } from '../types';

const STATUS_TILES: OrderStatus[] = ['New', 'Accepted', 'Preparing', 'Packed', 'Out for Delivery', 'Delivered'];

export default function DashboardScreen() {
  const { store, currentUser } = useAuth();
  const [queue, setQueue] = useState<StoreOrderQueueRow[]>([]);
  const [lowStock, setLowStock] = useState<LowStockRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [queueResp, lowStockResp] = await Promise.all([
        api.getOrderQueue(),
        api.getLowStock(currentUser?.communityId ?? undefined),
      ]);
      setQueue(queueResp.data.data || []);
      const allLowStock = lowStockResp.data.data || [];
      setLowStock(
        currentUser?.storeId ? allLowStock.filter((r) => r.storeId === currentUser.storeId) : allLowStock
      );
    } catch {
      // Swallow — dashboard tiles degrade gracefully; order queue screen surfaces real errors.
    }
  }, [currentUser]);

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

  const todaysRevenue = queue
    .filter((o) => o.status === 'Delivered')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const countFor = (status: OrderStatus) => queue.filter((o) => o.status === status).length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: spacing.lg }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.greeting}>{store?.name || 'Your Store'}</Text>
      <Text style={styles.status}>
        {store?.isPaused ? 'Orders paused' : store?.isOpen ? 'Open for orders' : 'Closed'}
      </Text>

      <Card style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Today's Revenue" />
        <Text style={styles.revenue}>₹{todaysRevenue.toFixed(2)}</Text>
        <Text style={styles.revenueSub}>{queue.length} orders today</Text>
      </Card>

      <View style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Today's Orders" />
        <View style={styles.tileGrid}>
          {STATUS_TILES.map((status) => (
            <View key={status} style={[styles.tile, { borderColor: statusColor[status] }]}>
              <Text style={[styles.tileCount, { color: statusColor[status] }]}>{countFor(status)}</Text>
              <Text style={styles.tileLabel}>{status}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Low Stock Products" />
        <Card>
          {lowStock.length === 0 ? (
            <EmptyState title="Stock levels look healthy" subtitle="No products are below their low-stock threshold." />
          ) : (
            lowStock.slice(0, 8).map((item) => (
              <View key={item.productId} style={styles.lowStockRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lowStockName}>{item.productName}</Text>
                  <Text style={styles.lowStockSub}>
                    Sellable: {item.sellableQty} (stock {item.stockQty} − reserved {item.reservedQty})
                  </Text>
                </View>
                <Text style={styles.lowStockThreshold}>≤ {item.lowStockThreshold}</Text>
              </View>
            ))
          )}
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  greeting: { fontSize: 22, fontWeight: '800', color: colors.text },
  status: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  revenue: { fontSize: 30, fontWeight: '800', color: colors.primary, marginTop: spacing.xs },
  revenueSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '31%',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  tileCount: { fontSize: 22, fontWeight: '800' },
  tileLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2, textAlign: 'center' },
  lowStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  lowStockName: { fontSize: 14, fontWeight: '600', color: colors.text },
  lowStockSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  lowStockThreshold: { fontSize: 12, color: colors.warning, fontWeight: '700' },
});
