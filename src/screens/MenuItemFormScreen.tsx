import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as api from '../api/endpoints';
import { Button, Card, SectionLabel } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';
import { MenuItem, VegFlag } from '../types';

const VEG_OPTIONS: { key: VegFlag; label: string }[] = [
  { key: 'veg', label: 'Veg' },
  { key: 'non_veg', label: 'Non-Veg' },
  { key: 'jain', label: 'Jain' },
];

export default function MenuItemFormScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const existing: MenuItem | undefined = route.params?.menuItem;

  const [name, setName] = useState(existing?.name || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [vegFlag, setVegFlag] = useState<VegFlag>((existing?.vegFlag as VegFlag) || 'veg');
  const [prepTime, setPrepTime] = useState(existing ? String(existing.preparationTimeMin) : '15');
  const [isDailySpecial, setIsDailySpecial] = useState(existing?.isDailySpecial ?? false);
  const [saving, setSaving] = useState(false);

  const [addonName, setAddonName] = useState('');
  const [addonPrice, setAddonPrice] = useState('');
  const [savedItemId, setSavedItemId] = useState<number | null>(existing?.id ?? null);
  const [addingAddon, setAddingAddon] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !price) return Alert.alert('Missing details', 'Enter a name and price.');
    setSaving(true);
    try {
      const { data } = await api.createMenuItem({
        name: name.trim(),
        description: description.trim() || null,
        price: Number(price),
        vegFlag,
        preparationTimeMin: Number(prepTime) || 15,
        comboId: null,
      });
      if (!data.success) throw new Error(data.message || 'Save failed');
      setSavedItemId(data.data);
      Alert.alert('Saved', 'Menu item saved. You can now add add-ons below.');
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddon = async () => {
    if (!savedItemId) return Alert.alert('Save the item first', 'Save the menu item before adding add-ons.');
    if (!addonName.trim() || !addonPrice) return Alert.alert('Missing details', 'Enter add-on name and price.');
    setAddingAddon(true);
    try {
      const { data } = await api.createAddon(savedItemId, addonName.trim(), Number(addonPrice));
      if (!data.success) throw new Error(data.message || 'Could not add add-on');
      setAddonName('');
      setAddonPrice('');
      Alert.alert('Added', 'Add-on saved (e.g. extra cheese, drinks).');
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || e.message);
    } finally {
      setAddingAddon(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <Card>
        <SectionLabel label="Item Details" />
        <Field label="Name" value={name} onChangeText={setName} />
        <Field label="Description" value={description} onChangeText={setDescription} />
        <Field label="Price" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
        <Field label="Preparation time (min)" value={prepTime} onChangeText={setPrepTime} keyboardType="number-pad" />
      </Card>

      <Card style={{ marginTop: spacing.lg }}>
        <SectionLabel label="Veg / Non-Veg / Jain" />
        <View style={styles.chipRow}>
          {VEG_OPTIONS.map((opt) => (
            <Pressable
              key={opt.key}
              style={[styles.chip, vegFlag === opt.key && styles.chipActive]}
              onPress={() => setVegFlag(opt.key)}
            >
              <Text style={[styles.chipText, vegFlag === opt.key && styles.chipTextActive]}>{opt.label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={{ marginTop: spacing.lg }}>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Daily Special</Text>
          <Switch value={isDailySpecial} onValueChange={setIsDailySpecial} trackColor={{ true: colors.primary }} />
        </View>
      </Card>

      <Button title="Save Menu Item" onPress={handleSave} loading={saving} style={{ marginTop: spacing.xl }} />

      <Card style={{ marginTop: spacing.xl }}>
        <SectionLabel label="Add-ons (extra cheese, drinks, etc.)" />
        <Field label="Add-on name" value={addonName} onChangeText={setAddonName} />
        <Field label="Add-on price" value={addonPrice} onChangeText={setAddonPrice} keyboardType="decimal-pad" />
        <Button title="Add" variant="secondary" onPress={handleAddAddon} loading={addingAddon} />
      </Card>
    </ScrollView>
  );
}

function Field(props: { label: string; value: string; onChangeText: (t: string) => void; keyboardType?: any }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.fieldLabel}>{props.label}</Text>
      <TextInput style={styles.input} value={props.value} onChangeText={props.onChangeText} keyboardType={props.keyboardType} />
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
  chipRow: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  chipTextActive: { color: colors.white },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
});
