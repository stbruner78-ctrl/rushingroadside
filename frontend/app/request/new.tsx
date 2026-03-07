import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRequestStore } from '../../src/store/requestStore';
import { COLORS, SPACING, BORDER_RADIUS, SERVICE_TYPES, SERVICE_PRICE } from '../../src/constants/theme';

export default function NewRequestScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { createRequest, isLoading } = useRequestStore();

  const [selectedService, setSelectedService] = useState(params.serviceType as string || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  const [notes, setNotes] = useState('');

  const validateForm = () => {
    if (!selectedService) {
      Alert.alert('Error', 'Please select a service type');
      return false;
    }
    if (!address.trim() || !city.trim() || !state.trim() || !zipCode.trim()) {
      Alert.alert('Error', 'Please fill in all address fields');
      return false;
    }
    if (!vehicleMake.trim() || !vehicleModel.trim() || !vehicleYear.trim() || !vehicleColor.trim()) {
      Alert.alert('Error', 'Please fill in all vehicle information');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      await createRequest({
        service_type: selectedService,
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        zip_code: zipCode.trim(),
        vehicle_make: vehicleMake.trim(),
        vehicle_model: vehicleModel.trim(),
        vehicle_year: vehicleYear.trim(),
        vehicle_color: vehicleColor.trim(),
        additional_notes: notes.trim(),
      });
      
      Alert.alert(
        'Request Submitted',
        'Your request has been submitted. A driver will be assigned shortly.',
        [{ text: 'OK', onPress: () => router.replace('/(tabs)/home') }]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const InputField = ({
    icon,
    placeholder,
    value,
    onChangeText,
    keyboardType = 'default',
    autoCapitalize = 'sentences',
  }: {
    icon: string;
    placeholder: string;
    value: string;
    onChangeText: (text: string) => void;
    keyboardType?: any;
    autoCapitalize?: any;
  }) => (
    <View style={styles.inputContainer}>
      <Ionicons name={icon as any} size={18} color={COLORS.textSecondary} style={styles.inputIcon} />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textLight}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Service Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Service</Text>
            <View style={styles.servicesGrid}>
              {SERVICE_TYPES.map((service) => (
                <TouchableOpacity
                  key={service.id}
                  style={[
                    styles.serviceOption,
                    selectedService === service.id && styles.serviceOptionSelected,
                    selectedService === service.id && { borderColor: service.color },
                  ]}
                  onPress={() => setSelectedService(service.id)}
                >
                  <View style={[styles.serviceIconSmall, { backgroundColor: service.color + '20' }]}>
                    <Ionicons name={service.icon as any} size={24} color={service.color} />
                  </View>
                  <Text style={[
                    styles.serviceOptionLabel,
                    selectedService === service.id && { color: service.color },
                  ]}>
                    {service.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Location */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Location</Text>
            <View style={styles.card}>
              <InputField
                icon="location-outline"
                placeholder="Street Address"
                value={address}
                onChangeText={setAddress}
              />
              <View style={styles.row}>
                <View style={styles.flex2}>
                  <InputField
                    icon="business-outline"
                    placeholder="City"
                    value={city}
                    onChangeText={setCity}
                  />
                </View>
                <View style={styles.flex1}>
                  <InputField
                    icon="map-outline"
                    placeholder="State"
                    value={state}
                    onChangeText={setState}
                    autoCapitalize="characters"
                  />
                </View>
              </View>
              <View style={styles.halfWidth}>
                <InputField
                  icon="pin-outline"
                  placeholder="ZIP Code"
                  value={zipCode}
                  onChangeText={setZipCode}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {/* Vehicle Info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Vehicle Information</Text>
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={styles.flex1}>
                  <InputField
                    icon="car-outline"
                    placeholder="Make"
                    value={vehicleMake}
                    onChangeText={setVehicleMake}
                  />
                </View>
                <View style={styles.flex1}>
                  <InputField
                    icon="car-sport-outline"
                    placeholder="Model"
                    value={vehicleModel}
                    onChangeText={setVehicleModel}
                  />
                </View>
              </View>
              <View style={styles.row}>
                <View style={styles.flex1}>
                  <InputField
                    icon="calendar-outline"
                    placeholder="Year"
                    value={vehicleYear}
                    onChangeText={setVehicleYear}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.flex1}>
                  <InputField
                    icon="color-palette-outline"
                    placeholder="Color"
                    value={vehicleColor}
                    onChangeText={setVehicleColor}
                  />
                </View>
              </View>
            </View>
          </View>

          {/* Additional Notes */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Additional Notes (Optional)</Text>
            <View style={styles.card}>
              <TextInput
                style={styles.notesInput}
                placeholder="Any additional details about your situation..."
                placeholderTextColor={COLORS.textLight}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          </View>

          {/* Submit Button */}
          <View style={styles.priceInfo}>
            <Text style={styles.priceLabel}>Service Total:</Text>
            <Text style={styles.priceValue}>${SERVICE_PRICE}.00</Text>
          </View>
          
          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <>
                <Ionicons name="send" size={20} color={COLORS.primary} />
                <Text style={styles.submitButtonText}>Submit Request</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  serviceOption: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  serviceOptionSelected: {
    backgroundColor: COLORS.white,
  },
  serviceIconSmall: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  serviceOptionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.sm,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputIcon: {
    marginRight: SPACING.xs,
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.sm,
    fontSize: 15,
    color: COLORS.text,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  halfWidth: {
    width: '50%',
  },
  notesInput: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: 15,
    color: COLORS.text,
    minHeight: 80,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  priceInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  priceLabel: {
    fontSize: 16,
    color: COLORS.white,
  },
  priceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.accentLight,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    marginTop: SPACING.md,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
    marginLeft: SPACING.sm,
  },
});
