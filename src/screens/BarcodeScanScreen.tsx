import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation, useRoute } from '@react-navigation/native';
import { colors, spacing } from '../theme/theme';
import { Button } from '../components/UI';

export default function BarcodeScanScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (permission && !permission.granted) requestPermission();
  }, [permission]);

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Checking camera permission…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Camera access is needed to scan barcodes.</Text>
        <Button title="Grant Permission" onPress={requestPermission} style={{ marginTop: spacing.lg }} />
      </View>
    );
  }

  const handleScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    if (route.params?.target === 'products') {
      navigation.navigate('ProductForm', { scannedBarcode: data });
    } else {
      navigation.goBack();
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'] }}
        onBarcodeScanned={scanned ? undefined : handleScanned}
      />
      <View style={styles.overlay}>
        <View style={styles.frame} />
        <Text style={styles.hint}>Align the barcode within the frame</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: colors.bg },
  text: { color: colors.text, fontSize: 14, textAlign: 'center' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: { width: 260, height: 160, borderWidth: 3, borderColor: colors.accent, borderRadius: 12 },
  hint: { color: '#fff', marginTop: spacing.lg, fontSize: 13 },
});
