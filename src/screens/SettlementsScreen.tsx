import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as api from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { Badge, EmptyState } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';
import { SettlementSummaryRow } from '../types';

export default function SettlementsScreen() {
  const { currentUser } = useAuth();
  const [rows, setRows] = useState<SettlementSummaryRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.getSettlements(currentUser?.storeId ?? undefined);
      setRows(data.data || []);
    } catch (e: any) {
      Alert.alert('Could not load settlements', e?.response?.data?.message || e.message);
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

  return (
    <FlatList
      style={styles.container}
      data={rows}
      keyExtractor={(item) => String(item.settlementId)}
      contentContainerStyle={{ padding: spacing.lg, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListEmptyComponent={
        <EmptyState title="No settlements yet" subtitle="Settlement periods will appear here once Admin processes payouts." />
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.period}>
              {item.periodStart} → {item.periodEnd}
            </Text>
            <Badge label={item.status === 'paid' ? 'Paid' : 'Pending'} color={item.status === 'paid' ? colors.success : colors.warning} />
          </View>
          <View style={styles.amountRow}>
            <AmountItem label="Gross" value={item.grossAmount} />
            <AmountItem label="Commission" value={item.commissionAmount} negative />
            <AmountItem label="Net Payable" value={item.netPayable} highlight />
          </View>
          {item.paidAt && <Text style={styles.paidAt}>Paid on {new Date(item.paidAt).toLocaleDateString()}</Text>}
        </View>
      )}
    />
  );
}

function AmountItem({ label, value, negative, highlight }: { label: string; value: number; negative?: boolean; highlight?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.amountLabel}>{label}</Text>
      <Text
        style={[
          styles.amountValue,
          negative && { color: colors.danger },
          highlight && { color: colors.primary, fontWeight: '800' },
        ]}
      >
        {negative ? '-' : ''}₹{value.toFixed(2)}
      </Text>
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
  period: { fontSize: 13, fontWeight: '700', color: colors.text },
  amountRow: { flexDirection: 'row', marginTop: spacing.md },
  amountLabel: { fontSize: 11, color: colors.textMuted },
  amountValue: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 2 },
  paidAt: { fontSize: 11, color: colors.textMuted, marginTop: spacing.sm },
});
