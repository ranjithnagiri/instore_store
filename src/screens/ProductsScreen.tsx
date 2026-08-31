import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as api from '../api/endpoints';
import { Badge, EmptyState } from '../components/UI';
import { colors, radius, spacing } from '../theme/theme';
import { Product } from '../types';

export default function ProductsScreen() {
  const navigation = useNavigation<any>();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.getProducts();
      setProducts(data.data || []);
    } catch (e: any) {
      Alert.alert('Could not load products', e?.response?.data?.message || e.message);
    }
  }, []);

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

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode || '').includes(search)
  );

  const quickAdjustStock = (product: Product, delta: number) => {
    Alert.prompt?.(
      'Adjust Stock',
      `Current: ${product.stockQty ?? 0}. Enter new stock quantity for ${product.name}:`,
      async (value) => {
        const qty = Number(value);
        if (Number.isNaN(qty) || qty < 0) return Alert.alert('Invalid quantity');
        try {
          await api.updateStock(product.id, qty);
          load();
        } catch (e: any) {
          Alert.alert('Error', e?.response?.data?.message || e.message);
        }
      },
      'plain-text',
      String(product.stockQty ?? 0)
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <TextInput
          style={styles.search}
          placeholder="Search by name, SKU, or scan barcode"
          value={search}
          onChangeText={setSearch}
        />
        <Pressable style={styles.scanBtn} onPress={() => navigation.navigate('BarcodeScan', { target: 'products' })}>
          <Text style={styles.scanBtnText}>Scan</Text>
        </Pressable>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: spacing.lg, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<EmptyState title="No products yet" subtitle="Add your first product to get started." />}
        renderItem={({ item }) => (
          <Pressable
            style={styles.productCard}
            onPress={() => navigation.navigate('ProductForm', { product: item })}
            onLongPress={() => quickAdjustStock(item, 0)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.productName}>{item.name}</Text>
              <Text style={styles.productMeta}>
                {item.sku ? `SKU ${item.sku}` : 'No SKU'} • ₹{item.sellingPrice.toFixed(2)}
              </Text>
            </View>
            {!item.isActive && <Badge label="Inactive" color={colors.textMuted} />}
          </Pressable>
        )}
      />

      <Pressable style={styles.fab} onPress={() => navigation.navigate('ProductForm', {})}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  toolbar: { flexDirection: 'row', gap: spacing.sm, padding: spacing.lg, paddingBottom: 0 },
  search: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
  },
  scanBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  scanBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  productName: { fontSize: 14, fontWeight: '700', color: colors.text },
  productMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  fabText: { color: colors.white, fontSize: 28, fontWeight: '700', marginTop: -2 },
});
