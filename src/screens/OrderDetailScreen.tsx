import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as api from '../api/endpoints';
import { Badge, Button, Card, SectionLabel } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';
import { StoreOrderQueueRow } from '../types';

export default function OrderDetailScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const initialOrder: StoreOrderQueueRow = route.params.order;

  const [order, setOrder] = useState(initialOrder);
  const [busy, setBusy] = useState(false);

  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState(false);

  const [subOrderItemId, setSubOrderItemId] = useState('');
  const [subNote, setSubNote] = useState('');
  const [showSub, setShowSub] = useState(false);

  const [otp, setOtp] = useState('');
  const [collectedAmount, setCollectedAmount] = useState(String(order.totalAmount));

  const isCod = order.paymentMode === 'cod';

  const setStatusLocally = (status: string) => setOrder((o) => ({ ...o, status }));

  const runAction = async (fn: () => Promise<any>, successStatus?: string, successMsg?: string) => {
    setBusy(true);
    try {
      const res = await fn();
      if (res?.data?.success === false) throw new Error(res.data.message || 'Action failed');
      if (successStatus) setStatusLocally(successStatus);
      if (successMsg) Alert.alert('Done', successMsg);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAccept = () => runAction(() => api.acceptOrder(order.orderId), 'Accepted', 'Order accepted.');

  const handleReject = () => {
    if (!rejectReason.trim()) return Alert.alert('Reason required', 'Please provide a reason for rejecting.');
    runAction(() => api.rejectOrder(order.orderId, rejectReason.trim()), 'Rejected', 'Order rejected.').then(() =>
      setShowReject(false)
    );
  };

  const handleProposeSubstitution = () => {
    const id = Number(subOrderItemId);
    if (!id || !subNote.trim()) return Alert.alert('Missing details', 'Enter the order item ID and a note for the customer.');
    runAction(() => api.proposeSubstitution(id, subNote.trim()), undefined, 'Substitution sent to customer. Awaiting response (auto-refunds after 15 min if no reply).').then(
      () => {
        setShowSub(false);
        setSubOrderItemId('');
        setSubNote('');
      }
    );
  };

  const handlePack = () => runAction(() => api.packOrder(order.orderId), 'Packed', 'Order marked as packed.');

  const handleDispatch = () =>
    runAction(() => api.dispatchOrder(order.orderId), 'Out for Delivery', 'Order dispatched for delivery.');

  const handleDeliver = () => {
    if (!otp || otp.length < 4) return Alert.alert('OTP required', 'Enter the delivery OTP provided by the customer.');
    const amount = isCod ? Number(collectedAmount) : undefined;
    if (isCod && (Number.isNaN(amount) || amount === undefined)) {
      return Alert.alert('Invalid amount', 'Enter the amount collected from the customer.');
    }
    if (isCod && amount !== order.totalAmount) {
      Alert.alert(
        'Payment mismatch',
        `Collected ₹${amount} differs from order total ₹${order.totalAmount.toFixed(
          2
        )}. This will be flagged for admin review. Continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm anyway', onPress: () => submitDelivery(amount) },
        ]
      );
      return;
    }
    submitDelivery(amount);
  };

  const submitDelivery = (amount?: number) => {
    runAction(
      () => api.markDelivered(order.orderId, true, amount),
      'Delivered',
      'Delivery confirmed.'
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <View style={styles.header}>
        <View>
          <Text style={styles.orderNumber}>#{order.orderNumber}</Text>
          <Text style={styles.meta}>
            {order.residentName || 'Resident'} • {order.blockName ? `${order.blockName} ` : ''}
            {order.flatNumber || ''}
          </Text>
        </View>
        <Badge label={order.status} />
      </View>

      <Card style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Order Summary" />
        <Row label="Total Amount" value={`₹${order.totalAmount.toFixed(2)}`} />
        <Row label="Payment Mode" value={order.paymentMode.toUpperCase()} />
        <Row label="Placed" value={`${order.minutesSincePlaced} min ago`} />
        <Row label="Customer" value={order.residentMobile || '—'} />
      </Card>

      {order.status === 'New' && (
        <Card style={{ marginTop: spacing.lg }}>
          <SectionLabel label="Accept or Reject" />
          {!showReject ? (
            <View style={styles.rowButtons}>
              <Button title="Accept Order" onPress={handleAccept} loading={busy} style={{ flex: 1 }} />
              <Button
                title="Reject"
                variant="danger"
                onPress={() => setShowReject(true)}
                style={{ flex: 1 }}
              />
            </View>
          ) : (
            <>
              <TextInput
                style={styles.input}
                placeholder="Reason for rejection"
                value={rejectReason}
                onChangeText={setRejectReason}
              />
              <View style={styles.rowButtons}>
                <Button title="Confirm Reject" variant="danger" onPress={handleReject} loading={busy} style={{ flex: 1 }} />
                <Button title="Cancel" variant="secondary" onPress={() => setShowReject(false)} style={{ flex: 1 }} />
              </View>
            </>
          )}
        </Card>
      )}

      {(order.status === 'Accepted' || order.status === 'Preparing') && (
        <Card style={{ marginTop: spacing.lg }}>
          <SectionLabel label="Picking / Preparation" />
          <Text style={styles.helpText}>
            Pick items for this order. If an item is unavailable, propose a substitution or refund before packing —
            unresponded proposals auto-refund after 15 minutes.
          </Text>
          {!showSub ? (
            <View style={styles.rowButtons}>
              <Button title="Propose Substitution" variant="secondary" onPress={() => setShowSub(true)} style={{ flex: 1 }} />
              <Button title="Mark Packed" onPress={handlePack} loading={busy} style={{ flex: 1 }} />
            </View>
          ) : (
            <>
              <TextInput
                style={styles.input}
                placeholder="Order item ID"
                keyboardType="number-pad"
                value={subOrderItemId}
                onChangeText={setSubOrderItemId}
              />
              <TextInput
                style={styles.input}
                placeholder="Note to customer (e.g. suggested substitute)"
                value={subNote}
                onChangeText={setSubNote}
              />
              <View style={styles.rowButtons}>
                <Button title="Send to Customer" onPress={handleProposeSubstitution} loading={busy} style={{ flex: 1 }} />
                <Button title="Cancel" variant="secondary" onPress={() => setShowSub(false)} style={{ flex: 1 }} />
              </View>
            </>
          )}
        </Card>
      )}

      {order.status === 'Packed' && (
        <Card style={{ marginTop: spacing.lg }}>
          <SectionLabel label="Dispatch" />
          <Button title="Dispatch for Delivery" onPress={handleDispatch} loading={busy} />
        </Card>
      )}

      {order.status === 'Out for Delivery' && (
        <Card style={{ marginTop: spacing.lg }}>
          <SectionLabel label="Confirm Delivery" />
          <TextInput
            style={styles.input}
            placeholder="Delivery OTP"
            keyboardType="number-pad"
            maxLength={6}
            value={otp}
            onChangeText={setOtp}
          />
          {isCod && (
            <>
              <Text style={styles.helpText}>Collect Cash on Delivery and record the amount received.</Text>
              <TextInput
                style={styles.input}
                placeholder="Amount collected"
                keyboardType="decimal-pad"
                value={collectedAmount}
                onChangeText={setCollectedAmount}
              />
            </>
          )}
          <Button title="Confirm Delivered" onPress={handleDeliver} loading={busy} style={{ marginTop: spacing.sm }} />
        </Card>
      )}

      {(order.status === 'Delivered' || order.status === 'Rejected' || order.status === 'Cancelled') && (
        <Card style={{ marginTop: spacing.lg }}>
          <Text style={styles.helpText}>This order is closed. No further action is needed.</Text>
        </Card>
      )}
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  orderNumber: { fontSize: 20, fontWeight: '800', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: { color: colors.textMuted, fontSize: 13 },
  rowValue: { color: colors.text, fontSize: 13, fontWeight: '600' },
  rowButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    marginTop: spacing.sm,
    backgroundColor: colors.bg,
  },
  helpText: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xs, lineHeight: 18 },
});
