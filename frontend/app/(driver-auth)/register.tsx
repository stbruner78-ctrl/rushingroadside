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
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, SPACING, BORDER_RADIUS } from '../../src/constants/theme';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

type RegistrationStep = 'account' | 'license' | 'insurance' | 'vehicle' | 'payment' | 'background';

const STEPS: RegistrationStep[] = ['account', 'license', 'insurance', 'vehicle', 'payment', 'background'];

export default function DriverRegisterScreen() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<RegistrationStep>('account');
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  // Account info
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Driver's License
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseState, setLicenseState] = useState('');
  const [licenseExpiration, setLicenseExpiration] = useState('');
  const [licenseClass, setLicenseClass] = useState('C');

  // Insurance
  const [insuranceProvider, setInsuranceProvider] = useState('');
  const [insurancePolicyNumber, setInsurancePolicyNumber] = useState('');
  const [insuranceExpiration, setInsuranceExpiration] = useState('');
  const [insuranceCoverage, setInsuranceCoverage] = useState('');

  // Vehicle
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleVin, setVehicleVin] = useState('');

  // Payment
  const [accountHolderName, setAccountHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountType, setAccountType] = useState('checking');
  const [routingNumber, setRoutingNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');

  // Background Check
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [ssn, setSsn] = useState('');
  const [addressStreet, setAddressStreet] = useState('');
  const [addressCity, setAddressCity] = useState('');
  const [addressState, setAddressState] = useState('');
  const [addressZip, setAddressZip] = useState('');
  const [bgConsent, setBgConsent] = useState(false);

  const stepIndex = STEPS.indexOf(currentStep);
  const progress = ((stepIndex + 1) / STEPS.length) * 100;

  const getHeaders = () => ({
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  });

  const handleAccountSubmit = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/auth/register`, {
        email: email.trim(),
        password,
        name: name.trim(),
        phone: phone.trim(),
        role: 'driver',
      });
      
      const { access_token, user } = response.data;
      await AsyncStorage.setItem('auth_token', access_token);
      await AsyncStorage.setItem('user', JSON.stringify(user));
      setToken(access_token);
      setCurrentStep('license');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLicenseSubmit = async () => {
    if (!licenseNumber || !licenseState || !licenseExpiration) {
      Alert.alert('Error', 'Please fill in all license fields');
      return;
    }

    setIsLoading(true);
    try {
      await axios.put(`${API_URL}/api/driver/registration/license`, {
        license_number: licenseNumber,
        license_state: licenseState,
        license_expiration: licenseExpiration,
        license_class: licenseClass,
      }, { headers: getHeaders() });
      setCurrentStep('insurance');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save license info');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInsuranceSubmit = async () => {
    if (!insuranceProvider || !insurancePolicyNumber || !insuranceExpiration) {
      Alert.alert('Error', 'Please fill in all insurance fields');
      return;
    }

    setIsLoading(true);
    try {
      await axios.put(`${API_URL}/api/driver/registration/insurance`, {
        insurance_provider: insuranceProvider,
        insurance_policy_number: insurancePolicyNumber,
        insurance_expiration: insuranceExpiration,
        insurance_coverage: insuranceCoverage,
      }, { headers: getHeaders() });
      setCurrentStep('vehicle');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save insurance info');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVehicleSubmit = async () => {
    if (!vehicleMake || !vehicleModel || !vehicleYear || !vehicleColor || !vehiclePlate) {
      Alert.alert('Error', 'Please fill in all vehicle fields');
      return;
    }

    setIsLoading(true);
    try {
      await axios.put(`${API_URL}/api/driver/registration/vehicle`, {
        vehicle_make: vehicleMake,
        vehicle_model: vehicleModel,
        vehicle_year: vehicleYear,
        vehicle_color: vehicleColor,
        license_plate: vehiclePlate,
        vehicle_vin: vehicleVin,
      }, { headers: getHeaders() });
      setCurrentStep('payment');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save vehicle info');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePaymentSubmit = async () => {
    if (!accountHolderName || !bankName || !routingNumber || !accountNumber) {
      Alert.alert('Error', 'Please fill in all payment fields');
      return;
    }
    if (routingNumber.length !== 9) {
      Alert.alert('Error', 'Routing number must be 9 digits');
      return;
    }

    setIsLoading(true);
    try {
      await axios.put(`${API_URL}/api/driver/registration/payment`, {
        payment_account_holder: accountHolderName,
        payment_bank_name: bankName,
        payment_account_type: accountType,
        payment_routing_number: routingNumber,
        payment_account_number: accountNumber,
      }, { headers: getHeaders() });
      setCurrentStep('background');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save payment info');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackgroundSubmit = async () => {
    if (!dateOfBirth || !ssn || !addressStreet || !addressCity || !addressState || !addressZip) {
      Alert.alert('Error', 'Please fill in all background check fields');
      return;
    }
    if (!bgConsent) {
      Alert.alert('Error', 'You must consent to the background check to continue');
      return;
    }

    setIsLoading(true);
    try {
      await axios.put(`${API_URL}/api/driver/registration/background`, {
        bg_date_of_birth: dateOfBirth,
        bg_ssn: ssn,
        bg_address_street: addressStreet,
        bg_address_city: addressCity,
        bg_address_state: addressState,
        bg_address_zip: addressZip,
        bg_consent: bgConsent,
      }, { headers: getHeaders() });
      
      Alert.alert(
        'Registration Complete!',
        'Your application has been submitted. We will review your information and notify you once approved.',
        [{ text: 'OK', onPress: () => router.replace('/(driver)/dashboard') }]
      );
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to submit background info');
    } finally {
      setIsLoading(false);
    }
  };

  const getStepTitle = () => {
    switch (currentStep) {
      case 'account': return 'Create Account';
      case 'license': return "Driver's License";
      case 'insurance': return 'Insurance Information';
      case 'vehicle': return 'Vehicle Information';
      case 'payment': return 'Payment Information';
      case 'background': return 'Background Check';
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progress}%` }]} />
      </View>
      <Text style={styles.stepText}>Step {stepIndex + 1} of {STEPS.length}</Text>
    </View>
  );

  const renderAccountForm = () => (
    <>
      <View style={styles.inputContainer}>
        <Ionicons name="person-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          placeholderTextColor={COLORS.textLight}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="mail-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={COLORS.textLight}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="call-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Phone Number"
          placeholderTextColor={COLORS.textLight}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="lock-closed-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={COLORS.textLight}
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="lock-closed-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Confirm Password"
          placeholderTextColor={COLORS.textLight}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry={!showPassword}
        />
      </View>
    </>
  );

  const renderLicenseForm = () => (
    <>
      <View style={styles.inputContainer}>
        <Ionicons name="card-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="License Number"
          placeholderTextColor={COLORS.textLight}
          value={licenseNumber}
          onChangeText={setLicenseNumber}
          autoCapitalize="characters"
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="location-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="State (e.g., TX)"
          placeholderTextColor={COLORS.textLight}
          value={licenseState}
          onChangeText={setLicenseState}
          maxLength={2}
          autoCapitalize="characters"
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="calendar-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Expiration Date (MM/DD/YYYY)"
          placeholderTextColor={COLORS.textLight}
          value={licenseExpiration}
          onChangeText={setLicenseExpiration}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="document-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="License Class (e.g., C, CDL)"
          placeholderTextColor={COLORS.textLight}
          value={licenseClass}
          onChangeText={setLicenseClass}
        />
      </View>
    </>
  );

  const renderInsuranceForm = () => (
    <>
      <View style={styles.inputContainer}>
        <Ionicons name="shield-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Insurance Provider"
          placeholderTextColor={COLORS.textLight}
          value={insuranceProvider}
          onChangeText={setInsuranceProvider}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="document-text-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Policy Number"
          placeholderTextColor={COLORS.textLight}
          value={insurancePolicyNumber}
          onChangeText={setInsurancePolicyNumber}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="calendar-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Expiration Date (MM/DD/YYYY)"
          placeholderTextColor={COLORS.textLight}
          value={insuranceExpiration}
          onChangeText={setInsuranceExpiration}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="cash-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Coverage Amount (optional)"
          placeholderTextColor={COLORS.textLight}
          value={insuranceCoverage}
          onChangeText={setInsuranceCoverage}
        />
      </View>
    </>
  );

  const renderVehicleForm = () => (
    <>
      <View style={styles.inputContainer}>
        <Ionicons name="car-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Vehicle Make (e.g., Ford)"
          placeholderTextColor={COLORS.textLight}
          value={vehicleMake}
          onChangeText={setVehicleMake}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="car-sport-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Vehicle Model (e.g., F-150)"
          placeholderTextColor={COLORS.textLight}
          value={vehicleModel}
          onChangeText={setVehicleModel}
        />
      </View>
      <View style={styles.row}>
        <View style={[styles.inputContainer, styles.halfInput]}>
          <TextInput
            style={styles.input}
            placeholder="Year"
            placeholderTextColor={COLORS.textLight}
            value={vehicleYear}
            onChangeText={setVehicleYear}
            keyboardType="numeric"
            maxLength={4}
          />
        </View>
        <View style={[styles.inputContainer, styles.halfInput]}>
          <TextInput
            style={styles.input}
            placeholder="Color"
            placeholderTextColor={COLORS.textLight}
            value={vehicleColor}
            onChangeText={setVehicleColor}
          />
        </View>
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="pricetag-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="License Plate Number"
          placeholderTextColor={COLORS.textLight}
          value={vehiclePlate}
          onChangeText={setVehiclePlate}
          autoCapitalize="characters"
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="barcode-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="VIN (optional)"
          placeholderTextColor={COLORS.textLight}
          value={vehicleVin}
          onChangeText={setVehicleVin}
          autoCapitalize="characters"
        />
      </View>
    </>
  );

  const renderPaymentForm = () => (
    <>
      <Text style={styles.sectionNote}>Enter your bank details to receive payments for completed jobs.</Text>
      <View style={styles.inputContainer}>
        <Ionicons name="person-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Account Holder Name"
          placeholderTextColor={COLORS.textLight}
          value={accountHolderName}
          onChangeText={setAccountHolderName}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="business-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Bank Name"
          placeholderTextColor={COLORS.textLight}
          value={bankName}
          onChangeText={setBankName}
        />
      </View>
      <View style={styles.accountTypeRow}>
        <TouchableOpacity
          style={[styles.accountTypeBtn, accountType === 'checking' && styles.accountTypeBtnActive]}
          onPress={() => setAccountType('checking')}
        >
          <Text style={[styles.accountTypeText, accountType === 'checking' && styles.accountTypeTextActive]}>Checking</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.accountTypeBtn, accountType === 'savings' && styles.accountTypeBtnActive]}
          onPress={() => setAccountType('savings')}
        >
          <Text style={[styles.accountTypeText, accountType === 'savings' && styles.accountTypeTextActive]}>Savings</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="git-branch-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Routing Number (9 digits)"
          placeholderTextColor={COLORS.textLight}
          value={routingNumber}
          onChangeText={setRoutingNumber}
          keyboardType="numeric"
          maxLength={9}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="card-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Account Number"
          placeholderTextColor={COLORS.textLight}
          value={accountNumber}
          onChangeText={setAccountNumber}
          keyboardType="numeric"
          secureTextEntry
        />
      </View>
    </>
  );

  const renderBackgroundForm = () => (
    <>
      <Text style={styles.sectionNote}>This information is required for your background check.</Text>
      <View style={styles.inputContainer}>
        <Ionicons name="calendar-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Date of Birth (MM/DD/YYYY)"
          placeholderTextColor={COLORS.textLight}
          value={dateOfBirth}
          onChangeText={setDateOfBirth}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="lock-closed-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Social Security Number"
          placeholderTextColor={COLORS.textLight}
          value={ssn}
          onChangeText={setSsn}
          keyboardType="numeric"
          secureTextEntry
          maxLength={9}
        />
      </View>
      <Text style={styles.addressLabel}>Current Address</Text>
      <View style={styles.inputContainer}>
        <Ionicons name="home-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Street Address"
          placeholderTextColor={COLORS.textLight}
          value={addressStreet}
          onChangeText={setAddressStreet}
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="business-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="City"
          placeholderTextColor={COLORS.textLight}
          value={addressCity}
          onChangeText={setAddressCity}
        />
      </View>
      <View style={styles.row}>
        <View style={[styles.inputContainer, styles.halfInput]}>
          <TextInput
            style={styles.input}
            placeholder="State"
            placeholderTextColor={COLORS.textLight}
            value={addressState}
            onChangeText={setAddressState}
            maxLength={2}
            autoCapitalize="characters"
          />
        </View>
        <View style={[styles.inputContainer, styles.halfInput]}>
          <TextInput
            style={styles.input}
            placeholder="ZIP Code"
            placeholderTextColor={COLORS.textLight}
            value={addressZip}
            onChangeText={setAddressZip}
            keyboardType="numeric"
            maxLength={5}
          />
        </View>
      </View>
      <TouchableOpacity style={styles.consentRow} onPress={() => setBgConsent(!bgConsent)}>
        <View style={[styles.checkbox, bgConsent && styles.checkboxChecked]}>
          {bgConsent && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
        </View>
        <Text style={styles.consentText}>
          I consent to a background check and verify that all information provided is accurate.
        </Text>
      </TouchableOpacity>
    </>
  );

  const handleSubmit = () => {
    switch (currentStep) {
      case 'account': handleAccountSubmit(); break;
      case 'license': handleLicenseSubmit(); break;
      case 'insurance': handleInsuranceSubmit(); break;
      case 'vehicle': handleVehicleSubmit(); break;
      case 'payment': handlePaymentSubmit(); break;
      case 'background': handleBackgroundSubmit(); break;
    }
  };

  const renderForm = () => {
    switch (currentStep) {
      case 'account': return renderAccountForm();
      case 'license': return renderLicenseForm();
      case 'insurance': return renderInsuranceForm();
      case 'vehicle': return renderVehicleForm();
      case 'payment': return renderPaymentForm();
      case 'background': return renderBackgroundForm();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            {currentStep !== 'account' && (
              <TouchableOpacity
                onPress={() => setCurrentStep(STEPS[stepIndex - 1])}
                style={styles.backButton}
              >
                <Ionicons name="arrow-back" size={24} color={COLORS.white} />
              </TouchableOpacity>
            )}
            {currentStep === 'account' && (
              <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color={COLORS.white} />
              </TouchableOpacity>
            )}
            <View style={styles.driverBadge}>
              <Ionicons name="car" size={16} color={COLORS.white} />
              <Text style={styles.driverBadgeText}>DRIVER REGISTRATION</Text>
            </View>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {renderStepIndicator()}
            <Text style={styles.formTitle}>{getStepTitle()}</Text>
            
            {renderForm()}

            <TouchableOpacity
              style={[styles.button, isLoading && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.buttonText}>
                  {currentStep === 'background' ? 'Submit Application' : 'Continue'}
                </Text>
              )}
            </TouchableOpacity>

            {currentStep === 'account' && (
              <View style={styles.footer}>
                <Text style={styles.footerText}>Already registered? </Text>
                <TouchableOpacity onPress={() => router.push('/(driver-auth)/login')}>
                  <Text style={styles.linkText}>Sign In</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: SPACING.md,
  },
  header: {
    alignItems: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: 0,
    padding: SPACING.sm,
  },
  driverBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    gap: SPACING.xs,
  },
  driverBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  form: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
  },
  stepIndicator: {
    marginBottom: SPACING.md,
  },
  progressBar: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
  },
  stepText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  formTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  sectionNote: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  addressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputIcon: {
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.sm,
    fontSize: 16,
    color: COLORS.text,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  halfInput: {
    flex: 1,
  },
  accountTypeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  accountTypeBtn: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  accountTypeBtnActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  accountTypeText: {
    fontSize: 14,
    color: COLORS.text,
  },
  accountTypeTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: SPACING.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  checkboxChecked: {
    backgroundColor: COLORS.accent,
  },
  consentText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  button: {
    backgroundColor: COLORS.accent,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.lg,
  },
  footerText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  linkText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.accent,
  },
});
