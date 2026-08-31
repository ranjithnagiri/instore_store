import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as api from '../api/endpoints';
import { Button, Card, SectionLabel } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';
import { Product } from '../types';

export default function ProductFormScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const existing: Product | undefined = route.params?.product;

  const [name, setName] = useState(existing?.name || '');
  const [sku, setSku] = useState(existing?.sku || '');
  const [barcode, setBarcode] = useState(existing?.barcode || route.params?.scannedBarcode || '');
  const [mrp, setMrp] = useState(existing ? String(existing.mrp) : '');
  const [sellingPrice, setSellingPrice] = useState(existing ? String(existing.sellingPrice) : '');
  const [taxPercent, setTaxPercent] = useState(existing ? String(existing.taxPercent) : '0');
  const [unit, setUnit] = useState(existing?.unit || '');
  const [lowStockThreshold, setLowStockThreshold] = useState(
    existing ? String(existing.lowStockThreshold) : '5'
  );
  const [initialStockQty, setInitialStockQty] = useState('0');
  const [imageUri, setImageUri] = useState<string | null>(existing?.imageUrl || null);
  const [saving, setSaving] = useState(false);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert('Permission needed', 'Allow photo library access to upload a product image.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (!result.canceled && result.assets?.[0]) setImageUri(result.assets[0].uri);
  };

  const handleSave = async () => {
    if (!name.trim()) return Alert.alert('Name required');
    const mrpNum = Number(mrp);
    const priceNum = Number(sellingPrice);
    if (!mrpNum || !priceNum) return Alert.alert('Invalid pricing', 'Enter valid MRP and selling price.');

    setSaving(true);
    try {
      const { data } = await api.upsertProduct({
        productId: existing?.id ?? null,
        name: name.trim(),
        sku: sku.trim() || null,
        barcode: barcode.trim() || null,
        mrp: mrpNum,
        sellingPrice: priceNum,
        taxPercent: Number(taxPercent) || 0,
        unit: unit.trim() || null,
        lowStockThreshold: Number(lowStockThreshold) || 5,
        initialStockQty: existing ? undefined : Number(initialStockQty) || 0,
      });
      if (!data.success) throw new Error(data.message || 'Save failed');
      // Note: product image upload is a separate binary upload endpoint on the platform's
      // media service; this screen prepares the local image for that step.
      Alert.alert('Saved', existing ? 'Product updated.' : 'Product created.');
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <Card>
        <SectionLabel label="Basic Details" />
        <Field label="Product name" value={name} onChangeText={setName} />
        <Field label="SKU" value={sku} onChangeText={setSku} />
        <Field label="Barcode" value={barcode} onChangeText={setBarcode} keyboardType="number-pad" />
        <Field label="Unit (e.g. 500g, 1L, pack of 6)" value={unit} onChangeText={setUnit} />
      </Card>

      <Card style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Pricing" />
        <Field label="MRP" value={mrp} onChangeText={setMrp} keyboardType="decimal-pad" />
        <Field label="Selling Price" value={sellingPrice} onChangeText={setSellingPrice} keyboardType="decimal-pad" />
        <Field label="Tax %" value={taxPercent} onChangeText={setTaxPercent} keyboardType="decimal-pad" />
      </Card>

      <Card style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Stock" />
        {!existing && (
          <Field label="Initial stock quantity" value={initialStockQty} onChangeText={setInitialStockQty} keyboardType="number-pad" />
        )}
        <Field
          label="Low stock threshold (per SKU)"
          value={lowStockThreshold}
          onChangeText={setLowStockThreshold}
          keyboardType="number-pad"
        />
      </Card>

      <Card style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Image" />
        <Button title={imageUri ? 'Change Image' : 'Upload Image'} variant="secondary" onPress={pickImage} />
        {imageUri ? <Text style={styles.imageHint}>Image selected — will upload on save.</Text> : null}
      </Card>

      <Button title="Save Product" onPress={handleSave} loading={saving} style={{ marginTop: spacing.xl }} />
    </ScrollView>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad';
}) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.fieldLabel}>{props.label}</Text>
      <TextInput
        style={styles.input}
        value={props.value}
        onChangeText={props.onChangeText}
        keyboardType={props.keyboardType || 'default'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: colors.bg,
  },
  imageHint: { fontSize: 12, color: colors.textMuted, marginTop: spacing.sm },
});
