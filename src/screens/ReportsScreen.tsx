import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as api from '../api/endpoints';
import { Card, EmptyState, SectionLabel } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';
import { BestSellerRow, DailySalesRow } from '../types';

function formatDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

const RANGE_OPTIONS = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
];

export default function ReportsScreen() {
  const [rangeIdx, setRangeIdx] = useState(0);
  const [dailySales, setDailySales] = useState<DailySalesRow[]>([]);
  const [bestSellers, setBestSellers] = useState<BestSellerRow[]>([]);

  const load = useCallback(async () => {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - RANGE_OPTIONS[rangeIdx].days);
    try {
      const [salesResp, bestResp] = await Promise.all([
        api.getDailySales(formatDate(from), formatDate(to)),
        api.getBestSellers(10),
      ]);
      setDailySales(salesResp.data.data || []);
      setBestSellers(bestResp.data.data || []);
    } catch (e: any) {
      Alert.alert('Could not load reports', e?.response?.data?.message || e.message);
    }
  }, [rangeIdx]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const totalGross = dailySales.reduce((s, r) => s + r.grossSales, 0);
  const totalOrders = dailySales.reduce((s, r) => s + r.ordersDelivered, 0);
  const totalDiscounts = dailySales.reduce((s, r) => s + r.totalDiscounts, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <View style={styles.rangeRow}>
        {RANGE_OPTIONS.map((opt, idx) => (
          <Pressable
            key={opt.label}
            style={[styles.rangeChip, rangeIdx === idx && styles.rangeChipActive]}
            onPress={() => setRangeIdx(idx)}
          >
            <Text style={[styles.rangeText, rangeIdx === idx && styles.rangeTextActive]}>{opt.label}</Text>
          </Pressable>
        ))}
      </View>

      <Card style={{ marginTop: spacing.md }}>
        <SectionLabel label="Sales Summary" />
        <View style={styles.summaryRow}>
          <SummaryItem label="Gross Sales" value={`₹${totalGross.toFixed(0)}`} />
          <SummaryItem label="Orders" value={String(totalOrders)} />
          <SummaryItem label="Discounts" value={`₹${totalDiscounts.toFixed(0)}`} />
        </View>
      </Card>

      <View style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Daily Breakdown" />
        <Card>
          {dailySales.length === 0 ? (
            <EmptyState title="No sales in this period" />
          ) : (
            dailySales
              .slice()
              .reverse()
              .map((row) => (
                <View key={row.saleDate} style={styles.dailyRow}>
                  <Text style={styles.dailyDate}>{row.saleDate}</Text>
                  <Text style={styles.dailyOrders}>{row.ordersDelivered} orders</Text>
                  <Text style={styles.dailyAmount}>₹{row.grossSales.toFixed(0)}</Text>
                </View>
              ))
          )}
        </Card>
      </View>

      <View style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Best Selling Products" />
        <Card>
          {bestSellers.length === 0 ? (
            <EmptyState title="No sales data yet" />
          ) : (
            bestSellers.map((row, idx) => (
              <View key={row.productId} style={styles.dailyRow}>
                <Text style={styles.rank}>{idx + 1}</Text>
                <Text style={[styles.dailyDate, { flex: 1 }]}>{row.productName}</Text>
                <Text style={styles.dailyOrders}>{row.totalQtySold} sold</Text>
                <Text style={styles.dailyAmount}>₹{row.totalRevenue.toFixed(0)}</Text>
              </View>
            ))
          )}
        </Card>
      </View>
    </ScrollView>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  rangeRow: { flexDirection: 'row', gap: spacing.sm },
  rangeChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rangeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  rangeText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  rangeTextActive: { color: colors.white },
  summaryRow: { flexDirection: 'row' },
  summaryValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  summaryLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  dailyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  rank: { width: 20, fontSize: 13, fontWeight: '700', color: colors.textMuted },
  dailyDate: { fontSize: 13, fontWeight: '600', color: colors.text },
  dailyOrders: { fontSize: 12, color: colors.textMuted },
  dailyAmount: { fontSize: 13, fontWeight: '700', color: colors.primary, marginLeft: 'auto' },
});
