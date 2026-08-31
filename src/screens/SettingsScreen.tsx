import React, { useCallback, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as api from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { Button, Card, SectionLabel } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';

interface DayHours {
  open: string; // "HH:mm"
  close: string;
}

function parseOperatingHours(json?: string | null): Record<string, DayHours> | null {
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isWithinOperatingHours(hours: Record<string, DayHours> | null): boolean {
  if (!hours) return true; // If unset, don't block toggling — admin hasn't configured hours yet.
  const now = new Date();
  const dayKey = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const today = hours[dayKey];
  if (!today) return false;
  const [openH, openM] = today.open.split(':').map(Number);
  const [closeH, closeM] = today.close.split(':').map(Number);
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return nowMinutes >= openMinutes && nowMinutes <= closeMinutes;
}

export default function SettingsScreen() {
  const { store, refreshStore, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(store?.isOpen ?? false);
  const [isPaused, setIsPaused] = useState(store?.isPaused ?? false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      await refreshStore();
    } catch {
      // ignore — screen still usable with cached values
    }
  }, [refreshStore]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  React.useEffect(() => {
    setIsOpen(store?.isOpen ?? false);
    setIsPaused(store?.isPaused ?? false);
  }, [store?.isOpen, store?.isPaused]);

  const operatingHours = useMemo(() => parseOperatingHours(store?.operatingHours), [store?.operatingHours]);
  const withinHours = useMemo(() => isWithinOperatingHours(operatingHours), [operatingHours]);

  const handleToggleOpen = async (value: boolean) => {
    if (value && !withinHours) {
      Alert.alert(
        'Outside operating hours',
        'You cannot open the store outside your configured operating hours. Contact Admin to update your hours if this is incorrect.'
      );
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.setOpenClose(value, isPaused);
      if (!data.success) throw new Error(data.message || 'Could not update status');
      setIsOpen(value);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePause = async (value: boolean) => {
    setSaving(true);
    try {
      const { data } = await api.setOpenClose(isOpen, value);
      if (!data.success) throw new Error(data.message || 'Could not update status');
      setIsPaused(value);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || e.message);
    } finally {
      setSaving(false);
    }
  };

  const liveStateLabel = isPaused ? 'Paused' : isOpen ? 'Open' : 'Closed';
  const liveStateColor = isPaused ? colors.warning : isOpen ? colors.success : colors.textMuted;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <Card>
        <SectionLabel label="Live Status" />
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: liveStateColor }]} />
          <Text style={[styles.statusText, { color: liveStateColor }]}>{liveStateLabel}</Text>
        </View>
        <Text style={styles.helpText}>
          "Paused" temporarily stops new orders while remaining open; "Closed" means you are outside your
          operating hours or have manually closed the store.
        </Text>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Store Open</Text>
          <Switch value={isOpen} onValueChange={handleToggleOpen} disabled={saving} trackColor={{ true: colors.primary }} />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Pause New Orders</Text>
          <Switch value={isPaused} onValueChange={handleTogglePause} disabled={saving} trackColor={{ true: colors.warning }} />
        </View>

        {!withinHours && (
          <Text style={styles.warningText}>
            You are currently outside configured operating hours. The store cannot be toggled Open until hours
            resume.
          </Text>
        )}
      </Card>

      <Card style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Store Profile" />
        <Row label="Store Name" value={store?.name || '—'} />
        <Row label="Store Type" value={store?.storeType || '—'} />
        <Row label="Preparation Time" value={`${store?.preparationTimeMin ?? '—'} min`} />
        <Row label="Delivery Time" value={`${store?.deliveryTimeMin ?? '—'} min`} />
        <Row
          label="Delivery Radius"
          value={store?.deliveryRadiusM ? `${(store.deliveryRadiusM / 1000).toFixed(1)} km` : '—'}
        />
        <Text style={styles.helpText}>
          Working hours, holidays, and delivery radius are configured by your community Admin. Contact Admin to
          change these.
        </Text>
      </Card>

      <Button title="Log Out" variant="danger" onPress={signOut} style={{ marginTop: spacing.xl }} />
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: spacing.sm },
  statusText: { fontSize: 16, fontWeight: '700' },
  helpText: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xs, lineHeight: 18 },
  warningText: { fontSize: 12, color: colors.danger, marginTop: spacing.md, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  switchLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: { color: colors.textMuted, fontSize: 13 },
  rowValue: { color: colors.text, fontSize: 13, fontWeight: '600' },
});
