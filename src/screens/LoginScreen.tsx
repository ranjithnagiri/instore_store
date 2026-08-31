import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';

export default function LoginScreen() {
  const { loginWithPassword, requestOtp, loginWithOtp } = useAuth();
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handlePasswordLogin = async () => {
    if (!mobile || !password) return Alert.alert('Missing details', 'Enter mobile number and password.');
    setLoading(true);
    try {
      await loginWithPassword(mobile.trim(), password);
    } catch (e: any) {
      Alert.alert('Login failed', e?.response?.data?.message || e.message || 'Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!mobile) return Alert.alert('Missing mobile number', 'Enter your registered mobile number.');
    setLoading(true);
    try {
      await requestOtp(mobile.trim());
      setOtpSent(true);
    } catch (e: any) {
      Alert.alert('Could not send OTP', e?.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) return Alert.alert('Enter OTP', 'Enter the 6-digit OTP sent to your mobile.');
    setLoading(true);
    try {
      await loginWithOtp(mobile.trim(), otp.trim());
    } catch (e: any) {
      Alert.alert('OTP verification failed', e?.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.brand}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoText}>S</Text>
        </View>
        <Text style={styles.title}>Store App</Text>
        <Text style={styles.subtitle}>Sign in with your Admin-issued credentials</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Mobile number</Text>
        <TextInput
          style={styles.input}
          value={mobile}
          onChangeText={setMobile}
          placeholder="10-digit mobile number"
          keyboardType="phone-pad"
          autoCapitalize="none"
        />

        {mode === 'password' ? (
          <>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry
            />
            <Button title="Log In" onPress={handlePasswordLogin} loading={loading} style={{ marginTop: spacing.md }} />
            <Text style={styles.switchLink} onPress={() => setMode('otp')}>
              Log in with OTP instead
            </Text>
          </>
        ) : (
          <>
            {otpSent && (
              <>
                <Text style={styles.label}>Enter OTP</Text>
                <TextInput
                  style={styles.input}
                  value={otp}
                  onChangeText={setOtp}
                  placeholder="6-digit OTP"
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </>
            )}
            {!otpSent ? (
              <Button title="Send OTP" onPress={handleSendOtp} loading={loading} style={{ marginTop: spacing.md }} />
            ) : (
              <Button title="Verify & Log In" onPress={handleVerifyOtp} loading={loading} style={{ marginTop: spacing.md }} />
            )}
            <Text style={styles.switchLink} onPress={() => { setMode('password'); setOtpSent(false); }}>
              Log in with password instead
            </Text>
          </>
        )}
      </View>

      <Text style={styles.footer}>Forgot your password? Contact your community Admin to reset access.</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.xl, justifyContent: 'center' },
  brand: { alignItems: 'center', marginBottom: spacing.xxl },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  logoText: { color: colors.white, fontSize: 28, fontWeight: '800' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textMuted, marginTop: spacing.xs, textAlign: 'center' },
  form: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: spacing.xs, marginTop: spacing.md },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  switchLink: {
    marginTop: spacing.lg,
    textAlign: 'center',
    color: colors.primary,
    fontWeight: '600',
    fontSize: 13,
  },
  footer: { textAlign: 'center', color: colors.textMuted, fontSize: 12, marginTop: spacing.xl },
});
