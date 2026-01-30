import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Switch } from 'react-native';
import { useState, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { 
  Calculator, 
  Wallet, 
  TrendingUp, 
  Save, 
  Plus, 
  Trash2, 
  ChevronRight,
  ArrowRightLeft,
  Building,
  Home,
  Landmark
} from 'lucide-react-native';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================
const SQFT_TO_SQM = 0.092903;
const SQFT_TO_TSUBO = 35.5832;

interface PropertyData {
  id: string;
  name: string;
  price: string;
  area: string;
  areaUnit: 'sqft' | 'sqm';
  propertyType: 'apartment' | 'villa' | 'townhouse';
  isMortgage: boolean;
  serviceChargePerSqft: string;
  otherExpenses: string;
  vacancyRate: string;
  targetYield: string;
}

interface ExchangeRates {
  JPY: number;
  USD: number;
  EUR: number;
  GBP: number;
}

// ============================================================================
// UTILS
// ============================================================================
function formatCurrency(amount: number | null, currency: string): string {
  if (amount === null || isNaN(amount) || !isFinite(amount)) return '—';
  amount = Math.round(amount);

  if (currency === 'JPY') {
    const inMan = amount / 10000;
    if (inMan >= 10000) return `¥${(inMan / 10000).toFixed(1).replace(/\.0$/, '')}億`;
    if (inMan >= 1) return `¥${inMan.toFixed(0)}万`;
    return `¥${amount.toLocaleString()}`;
  }

  const symbols: Record<string, string> = { AED: 'AED ', USD: '$', EUR: '€', GBP: '£' };
  return symbols[currency] + amount.toLocaleString();
}

function parseNumber(val: string): number {
  return parseFloat(val.replace(/,/g, '')) || 0;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

// ============================================================================
// COMPONENTS
// ============================================================================
function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return (
    <View style={[styles.card, style]}>
      {children}
    </View>
  );
}

function Button({ 
  children, 
  onPress, 
  variant = 'primary',
  icon
}: { 
  children: React.ReactNode; 
  onPress: () => void; 
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: React.ReactNode;
}) {
  const variants = {
    primary: styles.buttonPrimary,
    secondary: styles.buttonSecondary,
    ghost: styles.buttonGhost
  };
  
  return (
    <TouchableOpacity onPress={onPress} style={[styles.button, variants[variant]]}>
      {icon}
      <Text style={[styles.buttonText, variant === 'primary' && styles.buttonTextPrimary]}>
        {children}
      </Text>
    </TouchableOpacity>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  label,
  prefix,
  suffix,
  keyboardType = 'default'
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  label?: string;
  prefix?: string;
  suffix?: string;
  keyboardType?: any;
}) {
  return (
    <View style={styles.inputContainer}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      <View style={styles.inputWrapper}>
        {prefix && <Text style={styles.inputPrefix}>{prefix}</Text>}
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          keyboardType={keyboardType}
          style={[styles.input, prefix && styles.inputWithPrefix]}
          placeholderTextColor="#94a3b8"
        />
        {suffix && <Text style={styles.inputSuffix}>{suffix}</Text>}
      </View>
    </View>
  );
}

function StatCard({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={[styles.statCard, highlight && styles.statCardHighlight]}>
      <Text style={[styles.statLabel, highlight && styles.statLabelHighlight]}>{label}</Text>
      <Text style={[styles.statValue, highlight && styles.statValueHighlight]}>{value}</Text>
    </View>
  );
}

// ============================================================================
// MAIN APP
// ============================================================================
export default function App() {
  const [activeTab, setActiveTab] = useState<'calculator' | 'saved'>('calculator');
  const [properties, setProperties] = useState<PropertyData[]>([{
    id: generateId(),
    name: 'Property 1',
    price: '',
    area: '',
    areaUnit: 'sqft',
    propertyType: 'apartment',
    isMortgage: false,
    serviceChargePerSqft: '20',
    otherExpenses: '5000',
    vacancyRate: '5',
    targetYield: '5'
  }]);
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [saved, setSaved] = useState<PropertyData[][]>([]);

  useEffect(() => {
    fetch('https://api.exchangerate-api.com/v4/latest/AED')
      .then(r => r.json())
      .then(data => setRates({ JPY: data.rates.JPY, USD: data.rates.USD, EUR: data.rates.EUR, GBP: data.rates.GBP }))
      .catch(() => setRates({ JPY: 40.5, USD: 0.272, EUR: 0.251, GBP: 0.215 }));
  }, []);

  const calculateProperty = (prop: PropertyData) => {
    const priceNum = parseNumber(prop.price);
    const areaNum = parseNumber(prop.area);
    
    if (!priceNum || !areaNum) return null;
    
    const pricePerSqFt = prop.areaUnit === 'sqft' ? priceNum / areaNum : priceNum / areaNum / SQFT_TO_SQM;
    const areaInSqft = prop.areaUnit === 'sqft' ? areaNum : areaNum / SQFT_TO_SQM;
    const annualServiceCharge = parseNumber(prop.serviceChargePerSqft) * areaInSqft;
    const targetYield = parseNumber(prop.targetYield) / 100;
    const calculatedAnnualRent = targetYield > 0 ? priceNum * targetYield : 0;
    const vacancyRate = parseNumber(prop.vacancyRate) / 100;
    const annualOther = parseNumber(prop.otherExpenses);
    const effectiveRent = calculatedAnnualRent * (1 - vacancyRate);
    const netIncome = effectiveRent - annualServiceCharge - annualOther;
    const netYield = priceNum > 0 ? (netIncome / priceNum) * 100 : 0;
    
    // Additional costs
    const dldFee = priceNum * 0.04;
    const brokerFee = priceNum * 0.02;
    const mortgageCosts = prop.isMortgage ? priceNum * 0.75 * 0.0025 + 290 + 2500 : 0;
    const totalCosts = dldFee + 580 + brokerFee + mortgageCosts;
    
    return {
      totalPrice: priceNum,
      pricePerSqFt,
      pricePerSqM: pricePerSqFt / SQFT_TO_SQM,
      pricePerTsubo: pricePerSqFt * SQFT_TO_TSUBO,
      areaInSqft,
      annualServiceCharge,
      calculatedAnnualRent,
      calculatedMonthlyRent: calculatedAnnualRent / 12,
      netIncome,
      netYield,
      totalCosts
    };
  };

  const updateProperty = (id: string, updates: Partial<PropertyData>) => {
    setProperties(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const addProperty = () => {
    if (properties.length >= 3) return;
    setProperties([...properties, {
      id: generateId(),
      name: `Property ${properties.length + 1}`,
      price: '',
      area: '',
      areaUnit: 'sqft',
      propertyType: 'apartment',
      isMortgage: false,
      serviceChargePerSqft: '20',
      otherExpenses: '5000',
      vacancyRate: '5',
      targetYield: '5'
    }]);
  };

  const removeProperty = (id: string) => {
    if (properties.length <= 1) return;
    setProperties(properties.filter(p => p.id !== id));
  };

  const saveCalculation = () => {
    setSaved([[...properties], ...saved].slice(0, 20));
  };

  const loadSaved = (index: number) => {
    setProperties(saved[index].map(p => ({ ...p, id: generateId() })));
    setActiveTab('calculator');
  };

  const deleteSaved = (index: number) => {
    setSaved(saved.filter((_, i) => i !== index));
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Dubai Property</Text>
        <Text style={styles.headerSubtitle}>Calculator</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          onPress={() => setActiveTab('calculator')}
          style={[styles.tab, activeTab === 'calculator' && styles.tabActive]}
        >
          <Calculator size={18} color={activeTab === 'calculator' ? '#fff' : '#64748b'} />
          <Text style={[styles.tabText, activeTab === 'calculator' && styles.tabTextActive]}>Calc</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => setActiveTab('saved')}
          style={[styles.tab, activeTab === 'saved' && styles.tabActive]}
        >
          <Save size={18} color={activeTab === 'saved' ? '#fff' : '#64748b'} />
          <Text style={[styles.tabText, activeTab === 'saved' && styles.tabTextActive]}>Saved</Text>
          {saved.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{saved.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'calculator' ? (
          <Animated.View entering={FadeIn}>
            {properties.map((prop, idx) => {
              const calc = calculateProperty(prop);
              return (
                <Animated.View key={prop.id} entering={FadeInUp.delay(idx * 100)}>
                  <Card style={styles.propertyCard}>
                    {/* Property Header */}
                    <View style={styles.propertyHeader}>
                      <Text style={styles.propertyName}>{prop.name}</Text>
                      {properties.length > 1 && (
                        <TouchableOpacity onPress={() => removeProperty(prop.id)}>
                          <Trash2 size={18} color="#ef4444" />
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Basic Info */}
                    <View style={styles.section}>
                      <Input
                        label="Property Name"
                        value={prop.name}
                        onChange={(v) => updateProperty(prop.id, { name: v })}
                      />
                      
                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Type</Text>
                          <View style={styles.segmentedControl}>
                            {(['apartment', 'villa', 'townhouse'] as const).map(type => (
                              <TouchableOpacity
                                key={type}
                                onPress={() => updateProperty(prop.id, { propertyType: type })}
                                style={[styles.segment, prop.propertyType === type && styles.segmentActive]}
                              >
                                <Text style={[styles.segmentText, prop.propertyType === type && styles.segmentTextActive]}>
                                  {type.charAt(0).toUpperCase() + type.slice(1)}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                        <View style={styles.flex1}>
                          <Input
                            label="Price"
                            prefix="AED"
                            value={prop.price}
                            onChange={(v) => updateProperty(prop.id, { price: v.replace(/[^0-9]/g, '') })}
                            keyboardType="numeric"
                          />
                        </View>
                      </View>

                      <View style={styles.row}>
                        <View style={styles.flex1}>
                          <Input
                            label="Area"
                            value={prop.area}
                            onChange={(v) => updateProperty(prop.id, { area: v.replace(/[^0-9.]/g, '') })}
                            keyboardType="numeric"
                          />
                        </View>
                        <View style={styles.flex1}>
                          <Text style={styles.inputLabel}>Unit</Text>
                          <View style={styles.segmentedControl}>
                            {(['sqft', 'sqm'] as const).map(unit => (
                              <TouchableOpacity
                                key={unit}
                                onPress={() => updateProperty(prop.id, { areaUnit: unit })}
                                style={[styles.segment, prop.areaUnit === unit && styles.segmentActive]}
                              >
                                <Text style={[styles.segmentText, prop.areaUnit === unit && styles.segmentTextActive]}>
                                  {unit === 'sqft' ? 'sq ft' : 'm²'}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      </View>
                    </View>

                    {/* Price Analysis */}
                    {calc && (
                      <View style={[styles.section, styles.sectionHighlight]}>
                        <Text style={styles.sectionTitle}>Price Analysis</Text>
                        <View style={styles.statsGrid}>
                          <StatCard label="Per sq ft" value={formatCurrency(calc.pricePerSqFt, 'AED')} />
                          <StatCard label="Per m²" value={formatCurrency(calc.pricePerSqM, 'AED')} />
                          <StatCard label="Per tsubo" value={formatCurrency(calc.pricePerTsubo, 'AED')} highlight />
                        </View>
                        <View style={styles.currencyRow}>
                          {rates && (
                            <>
                              <Text style={styles.currencyBadge}>¥{(calc.totalPrice * rates.JPY / 10000).toFixed(0)}万</Text>
                              <Text style={styles.currencyBadge}>${(calc.totalPrice * rates.USD / 1000).toFixed(0)}k</Text>
                            </>
                          )}
                        </View>
                      </View>
                    )}

                    {/* Costs */}
                    {calc && (
                      <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Additional Costs</Text>
                        <View style={styles.switchRow}>
                          <Text style={styles.switchLabel}>With Mortgage</Text>
                          <Switch
                            value={prop.isMortgage}
                            onValueChange={(v) => updateProperty(prop.id, { isMortgage: v })}
                            trackColor={{ false: '#cbd5e1', true: '#0f172a' }}
                          />
                        </View>
                        <View style={styles.costRow}>
                          <Text style={styles.costLabel}>DLD Fee (4%)</Text>
                          <Text style={styles.costValue}>{formatCurrency(calc.totalPrice * 0.04, 'AED')}</Text>
                        </View>
                        <View style={styles.costRow}>
                          <Text style={styles.costLabel}>Broker Fee (2%)</Text>
                          <Text style={styles.costValue}>{formatCurrency(calc.totalPrice * 0.02, 'AED')}</Text>
                        </View>
                        <View style={[styles.costRow, styles.costRowTotal]}>
                          <Text style={styles.costLabelTotal}>Grand Total</Text>
                          <Text style={styles.costValueTotal}>{formatCurrency(calc.totalPrice + calc.totalCosts, 'AED')}</Text>
                        </View>
                      </View>
                    )}

                    {/* Investment */}
                    {calc && (
                      <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Investment Analysis</Text>
                        <View style={styles.row}>
                          <View style={styles.flex1}>
                            <Input
                              label="Target Yield"
                              suffix="%"
                              value={prop.targetYield}
                              onChange={(v) => updateProperty(prop.id, { targetYield: v.replace(/[^0-9.]/g, '') })}
                              keyboardType="numeric"
                            />
                          </View>
                          <View style={styles.flex1}>
                            <View style={styles.calculatedBox}>
                              <Text style={styles.calculatedLabel}>Monthly Rent</Text>
                              <Text style={styles.calculatedValue}>{formatCurrency(calc.calculatedMonthlyRent, 'AED')}</Text>
                            </View>
                          </View>
                        </View>

                        <View style={styles.row}>
                          <View style={styles.flex1}>
                            <Input
                              label="Service Charge"
                              suffix="/sqft"
                              value={prop.serviceChargePerSqft}
                              onChange={(v) => updateProperty(prop.id, { serviceChargePerSqft: v.replace(/[^0-9.]/g, '') })}
                              keyboardType="numeric"
                            />
                          </View>
                          <View style={styles.flex1}>
                            <Input
                              label="Other Expenses"
                              suffix="/yr"
                              value={prop.otherExpenses}
                              onChange={(v) => updateProperty(prop.id, { otherExpenses: v.replace(/[^0-9]/g, '') })}
                              keyboardType="numeric"
                            />
                          </View>
                        </View>

                        <View style={styles.calculatedBoxSecondary}>
                          <Text style={styles.calculatedLabelSecondary}>
                            Service: {formatNumber(calc.areaInSqft)} sq ft × {prop.serviceChargePerSqft} AED = {formatCurrency(calc.annualServiceCharge, 'AED')}/year
                          </Text>
                        </View>

                        <View style={styles.statsGrid}>
                          <StatCard label="Gross Yield" value={`${prop.targetYield}%`} />
                          <StatCard label="Net Yield" value={`${calc.netYield.toFixed(2)}%`} highlight />
                        </View>

                        <View style={styles.incomeRow}>
                          <View style={styles.incomeItem}>
                            <Text style={styles.incomeLabel}>Net Annual Income</Text>
                            <Text style={styles.incomeValue}>{formatCurrency(calc.netIncome, 'AED')}</Text>
                          </View>
                          {rates && (
                            <Text style={styles.incomeJpy}>≈ {formatCurrency(calc.netIncome * rates.JPY, 'JPY')}/year</Text>
                          )}
                        </View>
                      </View>
                    )}
                  </Card>
                </Animated.View>
              );
            })}

            {properties.length < 3 && (
              <Button variant="secondary" onPress={addProperty} icon={<Plus size={18} color="#64748b" />}>
                Add Property
              </Button>
            )}

            <View style={styles.actionButtons}>
              <Button onPress={saveCalculation} icon={<Save size={18} color="#fff" />}>
                Save All
              </Button>
            </View>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn}>
            {saved.length === 0 ? (
              <View style={styles.emptyState}>
                <Save size={48} color="#cbd5e1" />
                <Text style={styles.emptyText}>No saved calculations</Text>
              </View>
            ) : (
              saved.map((calc, idx) => (
                <Card key={idx} style={styles.savedCard}>
                  <View style={styles.savedHeader}>
                    <View>
                      <Text style={styles.savedTitle}>{calc.length} Properties</Text>
                      <Text style={styles.savedDate}>Saved {new Date().toLocaleDateString()}</Text>
                    </View>
                    <View style={styles.savedActions}>
                      <TouchableOpacity onPress={() => loadSaved(idx)} style={styles.savedAction}>
                        <RefreshCw size={18} color="#0f172a" />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => deleteSaved(idx)} style={styles.savedActionDelete}>
                        <Trash2 size={18} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {calc[0].price && (
                    <Text style={styles.savedPrice}>{formatCurrency(parseNumber(calc[0].price), 'AED')}</Text>
                  )}
                </Card>
              ))
            )}
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ============================================================================
// STYLES
// ============================================================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#64748b',
    marginTop: -4,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tabActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#fff',
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  propertyCard: {
    padding: 0,
    overflow: 'hidden',
  },
  propertyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  propertyName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0f172a',
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  sectionHighlight: {
    backgroundColor: '#f8fafc',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  flex1: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  input: {
    flex: 1,
    height: 48,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#0f172a',
  },
  inputWithPrefix: {
    paddingLeft: 8,
  },
  inputPrefix: {
    paddingLeft: 16,
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '500',
  },
  inputSuffix: {
    paddingRight: 16,
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '500',
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
  },
  segmentTextActive: {
    color: '#0f172a',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 12,
  },
  statCardHighlight: {
    backgroundColor: '#0f172a',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
  },
  statLabelHighlight: {
    color: '#94a3b8',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  statValueHighlight: {
    color: '#fff',
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  currencyBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#0f172a',
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  costLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  costValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0f172a',
  },
  costRowTotal: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    marginTop: 8,
    paddingTop: 12,
  },
  costLabelTotal: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
  },
  costValueTotal: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  calculatedBox: {
    backgroundColor: '#dbeafe',
    borderRadius: 12,
    padding: 12,
    height: 80,
    justifyContent: 'center',
  },
  calculatedLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2563eb',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  calculatedValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e40af',
  },
  calculatedBoxSecondary: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  calculatedLabelSecondary: {
    fontSize: 13,
    color: '#64748b',
  },
  incomeRow: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
  },
  incomeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  incomeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#166534',
  },
  incomeValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#15803d',
  },
  incomeJpy: {
    fontSize: 12,
    color: '#22c55e',
    marginTop: 4,
    textAlign: 'right',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 12,
  },
  buttonPrimary: {
    backgroundColor: '#0f172a',
  },
  buttonSecondary: {
    backgroundColor: '#f1f5f9',
  },
  buttonGhost: {
    backgroundColor: 'transparent',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
  },
  buttonTextPrimary: {
    color: '#fff',
  },
  actionButtons: {
    marginTop: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 16,
  },
  savedCard: {
    marginBottom: 12,
  },
  savedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  savedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  savedDate: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  savedActions: {
    flexDirection: 'row',
    gap: 8,
  },
  savedAction: {
    width: 36,
    height: 36,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedActionDelete: {
    width: 36,
    height: 36,
    backgroundColor: '#fef2f2',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 12,
  },
});
