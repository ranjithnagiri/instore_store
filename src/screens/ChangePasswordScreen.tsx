import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import * as api from '../api/endpoints';
import { colors, radius, spacing } from '../theme/theme';

export default function ChangePasswordScreen() {
  const { completePasswordReset } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!current || !next || !confirm) return Alert.alert('Missing fields', 'Fill in all fields.');
    if (next.length < 8) return Alert.alert('Weak password', 'New password must be at least 8 characters.');
    if (next !== confirm) return Alert.alert('Mismatch', 'New password and confirmation do not match.');
    setLoading(true);
    try {
      const { data } = await api.changePassword(current, next);
      if (!data.success) throw new Error(data.message || 'Could not update password');
      completePasswordReset();
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Set a new password</Text>
      <Text style={styles.subtitle}>
        For security, you must set your own password before continuing.
      </Text>

      <View style={styles.form}>
        <Text style={styles.label}>Temporary / current password</Text>
        <TextInput style={styles.input} secureTextEntry value={current} onChangeText={setCurrent} />
        <Text style={styles.label}>New password</Text>
        <TextInput style={styles.input} secureTextEntry value={next} onChangeText={setNext} />
        <Text style={styles.label}>Confirm new password</Text>
        <TextInput style={styles.input} secureTextEntry value={confirm} onChangeText={setConfirm} />
        <Button title="Update Password" onPress={handleSubmit} loading={loading} style={{ marginTop: spacing.lg }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.xl, justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: spacing.xs },
  subtitle: { fontSize: 13, color: colors.textMuted, marginBottom: spacing.xl },
  form: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: spacing.xs, marginTop: spacing.md },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: colors.bg,
  },
});
