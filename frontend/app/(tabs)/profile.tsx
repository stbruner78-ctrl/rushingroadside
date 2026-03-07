import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  Modal,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/authStore';
import { useProfileStore, Vehicle, Address } from '../../src/store/profileStore';
import { COLORS, SPACING, BORDER_RADIUS, SERVICE_PRICE } from '../../src/constants/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { profile, fetchProfile, addVehicle, deleteVehicle, addAddress, deleteAddress, updateProfile, isLoading } = useProfileStore();
  
  const [refreshing, setRefreshing] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  
  // Vehicle form state
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  
  // Address form state
  const [addressStreet, setAddressStreet] = useState('');
  const [addressCity, setAddressCity] = useState('');
  const [addressState, setAddressState] = useState('');
  const [addressZip, setAddressZip] = useState('');
  const [addressLabel, setAddressLabel] = useState('Home');
  
  // Emergency contact state
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProfile();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  const handleAddVehicle = async () => {
    if (!vehicleMake || !vehicleModel || !vehicleYear || !vehicleColor) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    
    try {
      await addVehicle({
        make: vehicleMake,
        model: vehicleModel,
        year: vehicleYear,
        color: vehicleColor,
        license_plate: vehiclePlate,
        is_default: (profile?.vehicles?.length || 0) === 0,
      });
      setShowVehicleModal(false);
      resetVehicleForm();
      Alert.alert('Success', 'Vehicle added successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to add vehicle');
    }
  };

  const handleDeleteVehicle = (vehicle: Vehicle) => {
    Alert.alert(
      'Delete Vehicle',
      `Are you sure you want to delete ${vehicle.year} ${vehicle.make} ${vehicle.model}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteVehicle(vehicle.id),
        },
      ]
    );
  };

  const handleAddAddress = async () => {
    if (!addressStreet || !addressCity || !addressState || !addressZip) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    
    try {
      await addAddress({
        street: addressStreet,
        city: addressCity,
        state: addressState,
        zip_code: addressZip,
        label: addressLabel,
        is_default: (profile?.addresses?.length || 0) === 0,
      });
      setShowAddressModal(false);
      resetAddressForm();
      Alert.alert('Success', 'Address added successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to add address');
    }
  };

  const handleDeleteAddress = (address: Address) => {
    Alert.alert(
      'Delete Address',
      `Are you sure you want to delete this ${address.label} address?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteAddress(address.id),
        },
      ]
    );
  };

  const handleUpdateEmergencyContact = async () => {
    try {
      await updateProfile({
        emergency_contact_name: emergencyName,
        emergency_contact_phone: emergencyPhone,
      });
      setShowEmergencyModal(false);
      Alert.alert('Success', 'Emergency contact updated');
    } catch (error) {
      Alert.alert('Error', 'Failed to update emergency contact');
    }
  };

  const openEmergencyModal = () => {
    setEmergencyName(profile?.emergency_contact_name || '');
    setEmergencyPhone(profile?.emergency_contact_phone || '');
    setShowEmergencyModal(true);
  };

  const resetVehicleForm = () => {
    setVehicleMake('');
    setVehicleModel('');
    setVehicleYear('');
    setVehicleColor('');
    setVehiclePlate('');
  };

  const resetAddressForm = () => {
    setAddressStreet('');
    setAddressCity('');
    setAddressState('');
    setAddressZip('');
    setAddressLabel('Home');
  };

  const ProfileItem = ({ icon, label, value }: { icon: string; label: string; value: string }) => (
    <View style={styles.profileItem}>
      <View style={styles.profileItemIcon}>
        <Ionicons name={icon as any} size={20} color={COLORS.accent} />
      </View>
      <View style={styles.profileItemContent}>
        <Text style={styles.profileItemLabel}>{label}</Text>
        <Text style={styles.profileItemValue}>{value}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
      >
        {/* Profile Header */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <Text style={styles.userName}>{user?.name || 'User'}</Text>
          <Text style={styles.userEmail}>{user?.email || ''}</Text>
        </View>

        {/* Account Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Information</Text>
          <View style={styles.card}>
            <ProfileItem icon="person-outline" label="Full Name" value={user?.name || 'N/A'} />
            <ProfileItem icon="mail-outline" label="Email" value={user?.email || 'N/A'} />
            <ProfileItem icon="call-outline" label="Phone" value={user?.phone || 'N/A'} />
          </View>
        </View>

        {/* Saved Vehicles */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Vehicles</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => setShowVehicleModal(true)}>
              <Ionicons name="add-circle" size={24} color={COLORS.accent} />
            </TouchableOpacity>
          </View>
          <View style={styles.card}>
            {profile?.vehicles && profile.vehicles.length > 0 ? (
              profile.vehicles.map((vehicle) => (
                <View key={vehicle.id} style={styles.listItem}>
                  <View style={styles.listItemIcon}>
                    <Ionicons name="car" size={24} color={COLORS.accent} />
                  </View>
                  <View style={styles.listItemContent}>
                    <Text style={styles.listItemTitle}>
                      {vehicle.year} {vehicle.make} {vehicle.model}
                    </Text>
                    <Text style={styles.listItemSubtitle}>
                      {vehicle.color} {vehicle.license_plate && `• ${vehicle.license_plate}`}
                    </Text>
                    {vehicle.is_default && (
                      <View style={styles.defaultBadge}>
                        <Text style={styles.defaultBadgeText}>Default</Text>
                      </View>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => handleDeleteVehicle(vehicle)}>
                    <Ionicons name="trash-outline" size={20} color={COLORS.emergency} />
                  </TouchableOpacity>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No vehicles saved. Add your first vehicle!</Text>
            )}
          </View>
        </View>

        {/* Saved Addresses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Saved Addresses</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => setShowAddressModal(true)}>
              <Ionicons name="add-circle" size={24} color={COLORS.accent} />
            </TouchableOpacity>
          </View>
          <View style={styles.card}>
            {profile?.addresses && profile.addresses.length > 0 ? (
              profile.addresses.map((address) => (
                <View key={address.id} style={styles.listItem}>
                  <View style={styles.listItemIcon}>
                    <Ionicons name="location" size={24} color={COLORS.accent} />
                  </View>
                  <View style={styles.listItemContent}>
                    <Text style={styles.listItemTitle}>{address.label}</Text>
                    <Text style={styles.listItemSubtitle}>
                      {address.street}, {address.city}, {address.state} {address.zip_code}
                    </Text>
                    {address.is_default && (
                      <View style={styles.defaultBadge}>
                        <Text style={styles.defaultBadgeText}>Default</Text>
                      </View>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => handleDeleteAddress(address)}>
                    <Ionicons name="trash-outline" size={20} color={COLORS.emergency} />
                  </TouchableOpacity>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No addresses saved. Add your first address!</Text>
            )}
          </View>
        </View>

        {/* Emergency Contact */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Emergency Contact</Text>
            <TouchableOpacity style={styles.addButton} onPress={openEmergencyModal}>
              <Ionicons name="create-outline" size={24} color={COLORS.accent} />
            </TouchableOpacity>
          </View>
          <View style={styles.card}>
            {profile?.emergency_contact_name ? (
              <View style={styles.listItem}>
                <View style={styles.listItemIcon}>
                  <Ionicons name="alert-circle" size={24} color={COLORS.emergency} />
                </View>
                <View style={styles.listItemContent}>
                  <Text style={styles.listItemTitle}>{profile.emergency_contact_name}</Text>
                  <Text style={styles.listItemSubtitle}>{profile.emergency_contact_phone}</Text>
                </View>
              </View>
            ) : (
              <Text style={styles.emptyText}>No emergency contact set. Tap to add one.</Text>
            )}
          </View>
        </View>

        {/* Payment Link */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment</Text>
          <TouchableOpacity style={styles.paymentCard}>
            <View style={styles.paymentIconContainer}>
              <Ionicons name="card" size={28} color={COLORS.white} />
            </View>
            <View style={styles.paymentContent}>
              <Text style={styles.paymentTitle}>Add Payment Method</Text>
              <Text style={styles.paymentSubtitle}>
                All services are ${SERVICE_PRICE}. Payment collected upon service completion.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.emergency} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Version 1.0.0</Text>
      </ScrollView>

      {/* Add Vehicle Modal */}
      <Modal visible={showVehicleModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Vehicle</Text>
              <TouchableOpacity onPress={() => { setShowVehicleModal(false); resetVehicleForm(); }}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              <TextInput
                style={styles.modalInput}
                placeholder="Make (e.g., Toyota)"
                value={vehicleMake}
                onChangeText={setVehicleMake}
                placeholderTextColor={COLORS.textLight}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Model (e.g., Camry)"
                value={vehicleModel}
                onChangeText={setVehicleModel}
                placeholderTextColor={COLORS.textLight}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Year (e.g., 2020)"
                value={vehicleYear}
                onChangeText={setVehicleYear}
                keyboardType="numeric"
                placeholderTextColor={COLORS.textLight}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Color (e.g., Silver)"
                value={vehicleColor}
                onChangeText={setVehicleColor}
                placeholderTextColor={COLORS.textLight}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="License Plate (optional)"
                value={vehiclePlate}
                onChangeText={setVehiclePlate}
                autoCapitalize="characters"
                placeholderTextColor={COLORS.textLight}
              />
            </ScrollView>
            
            <TouchableOpacity
              style={[styles.modalButton, isLoading && styles.modalButtonDisabled]}
              onPress={handleAddVehicle}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.modalButtonText}>Save Vehicle</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Add Address Modal */}
      <Modal visible={showAddressModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Address</Text>
              <TouchableOpacity onPress={() => { setShowAddressModal(false); resetAddressForm(); }}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              <View style={styles.labelPicker}>
                {['Home', 'Work', 'Other'].map((label) => (
                  <TouchableOpacity
                    key={label}
                    style={[styles.labelOption, addressLabel === label && styles.labelOptionActive]}
                    onPress={() => setAddressLabel(label)}
                  >
                    <Text style={[styles.labelOptionText, addressLabel === label && styles.labelOptionTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={styles.modalInput}
                placeholder="Street Address"
                value={addressStreet}
                onChangeText={setAddressStreet}
                placeholderTextColor={COLORS.textLight}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="City"
                value={addressCity}
                onChangeText={setAddressCity}
                placeholderTextColor={COLORS.textLight}
              />
              <View style={styles.rowInputs}>
                <TextInput
                  style={[styles.modalInput, styles.halfInput]}
                  placeholder="State"
                  value={addressState}
                  onChangeText={setAddressState}
                  autoCapitalize="characters"
                  maxLength={2}
                  placeholderTextColor={COLORS.textLight}
                />
                <TextInput
                  style={[styles.modalInput, styles.halfInput]}
                  placeholder="ZIP Code"
                  value={addressZip}
                  onChangeText={setAddressZip}
                  keyboardType="numeric"
                  placeholderTextColor={COLORS.textLight}
                />
              </View>
            </ScrollView>
            
            <TouchableOpacity
              style={[styles.modalButton, isLoading && styles.modalButtonDisabled]}
              onPress={handleAddAddress}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.modalButtonText}>Save Address</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Emergency Contact Modal */}
      <Modal visible={showEmergencyModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Emergency Contact</Text>
              <TouchableOpacity onPress={() => setShowEmergencyModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              <TextInput
                style={styles.modalInput}
                placeholder="Contact Name"
                value={emergencyName}
                onChangeText={setEmergencyName}
                placeholderTextColor={COLORS.textLight}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Phone Number"
                value={emergencyPhone}
                onChangeText={setEmergencyPhone}
                keyboardType="phone-pad"
                placeholderTextColor={COLORS.textLight}
              />
            </ScrollView>
            
            <TouchableOpacity
              style={[styles.modalButton, isLoading && styles.modalButtonDisabled]}
              onPress={handleUpdateEmergencyContact}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.modalButtonText}>Save Contact</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  header: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  userEmail: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginLeft: SPACING.xs,
  },
  addButton: {
    padding: SPACING.xs,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  profileItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileItemContent: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  profileItemLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  profileItemValue: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: '500',
    marginTop: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  listItemIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listItemContent: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  listItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  listItemSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  defaultBadge: {
    backgroundColor: COLORS.accent + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
    marginTop: SPACING.xs,
  },
  defaultBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.accent,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: SPACING.md,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  paymentIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentContent: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  paymentSubtitle: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.emergency + '30',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.emergency,
    marginLeft: SPACING.sm,
  },
  versionText: {
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: 'center',
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  modalBody: {
    padding: SPACING.md,
  },
  modalInput: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: 16,
    color: COLORS.text,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  halfInput: {
    flex: 1,
  },
  labelPicker: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  labelOption: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  labelOptionActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  labelOptionText: {
    fontSize: 14,
    color: COLORS.text,
  },
  labelOptionTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  modalButton: {
    backgroundColor: COLORS.accent,
    margin: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  modalButtonDisabled: {
    opacity: 0.7,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
});
