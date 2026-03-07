import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useDriverStore } from '../../src/store/driverStore';
import { COLORS, SPACING, BORDER_RADIUS, SERVICE_TYPES, SERVICE_PRICE } from '../../src/constants/theme';

export default function ActiveJob() {
  const {
    assignedRequests,
    fetchAssignedRequests,
    startService,
    completeService,
    cancelRequest,
    isLoading,
  } = useDriverStore();
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchAssignedRequests();
      
      const interval = setInterval(() => {
        fetchAssignedRequests();
      }, 5000);
      
      return () => clearInterval(interval);
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAssignedRequests();
    setRefreshing(false);
  };

  const activeJob = assignedRequests.find(r => ['assigned', 'accepted', 'in_progress'].includes(r.status));

  const getServiceInfo = (serviceType: string) => {
    return SERVICE_TYPES.find(s => s.id === serviceType) || {
      id: serviceType,
      label: serviceType,
      icon: 'help-circle-outline',
      color: COLORS.textSecondary,
    };
  };

  const handleCallCustomer = () => {
    if (activeJob?.customer_phone) {
      Linking.openURL(`tel:${activeJob.customer_phone.replace(/[^0-9]/g, '')}`);
    }
  };

  const handleNavigate = () => {
    if (activeJob) {
      const address = encodeURIComponent(`${activeJob.address}, ${activeJob.city}, ${activeJob.state} ${activeJob.zip_code}`);
      Linking.openURL(`https://maps.google.com/?q=${address}`);
    }
  };

  const handleStartService = async () => {
    if (!activeJob) return;
    
    Alert.alert(
      'Start Service',
      'Have you arrived at the location?',
      [
        { text: 'Not Yet', style: 'cancel' },
        {
          text: 'Yes, Start Service',
          onPress: async () => {
            setActionLoading(true);
            try {
              await startService(activeJob.id);
              Alert.alert('Success', 'Service started. Complete when finished.');
            } catch (error: any) {
              Alert.alert('Error', error.message);
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleCompleteService = async () => {
    if (!activeJob) return;
    
    Alert.alert(
      'Complete Service',
      'Have you finished the service?',
      [
        { text: 'Not Yet', style: 'cancel' },
        {
          text: 'Yes, Complete',
          onPress: async () => {
            setActionLoading(true);
            try {
              await completeService(activeJob.id);
              Alert.alert('Success', `Service completed! You earned $${SERVICE_PRICE}.`);
            } catch (error: any) {
              Alert.alert('Error', error.message);
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleCancelJob = () => {
    if (!activeJob) return;
    
    Alert.alert(
      'Cancel Job',
      'Are you sure you want to cancel this job? It will be returned to the available jobs pool.',
      [
        { text: 'Keep Job', style: 'cancel' },
        {
          text: 'Cancel Job',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await cancelRequest(activeJob.id, 'Driver cancelled');
              Alert.alert('Cancelled', 'Job has been cancelled and returned to available jobs.');
            } catch (error: any) {
              Alert.alert('Error', error.message);
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  if (!activeJob) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.emptyContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
          }
        >
          <Ionicons name="car-outline" size={80} color={COLORS.textLight} />
          <Text style={styles.emptyTitle}>No Active Job</Text>
          <Text style={styles.emptySubtext}>
            Accept a job from the Requests tab to start earning.
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const service = getServiceInfo(activeJob.service_type);
  const isInProgress = activeJob.status === 'in_progress';

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
      >
        {/* Status Banner */}
        <View style={[styles.statusBanner, isInProgress ? styles.statusInProgress : styles.statusAssigned]}>
          <Ionicons
            name={isInProgress ? 'construct' : 'navigate'}
            size={24}
            color={COLORS.white}
          />
          <Text style={styles.statusText}>
            {isInProgress ? 'Service In Progress' : 'Navigate to Customer'}
          </Text>
        </View>

        {/* Service Info Card */}
        <View style={styles.card}>
          <View style={styles.serviceHeader}>
            <View style={[styles.serviceIcon, { backgroundColor: service.color + '20' }]}>
              <Ionicons name={service.icon as any} size={32} color={service.color} />
            </View>
            <View style={styles.serviceInfo}>
              <Text style={styles.serviceLabel}>{service.label}</Text>
              <Text style={styles.earningsLabel}>You'll earn: <Text style={styles.earningsValue}>${SERVICE_PRICE}</Text></Text>
            </View>
          </View>
        </View>

        {/* Customer Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Customer</Text>
          <View style={styles.customerInfo}>
            <View style={styles.customerAvatar}>
              <Ionicons name="person" size={24} color={COLORS.white} />
            </View>
            <View style={styles.customerDetails}>
              <Text style={styles.customerName}>{activeJob.customer_name || 'Customer'}</Text>
              <Text style={styles.customerPhone}>{activeJob.customer_phone || 'No phone'}</Text>
            </View>
            <TouchableOpacity style={styles.callButton} onPress={handleCallCustomer}>
              <Ionicons name="call" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Location */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Location</Text>
          <View style={styles.locationInfo}>
            <Ionicons name="location" size={24} color={COLORS.accent} />
            <View style={styles.locationDetails}>
              <Text style={styles.addressText}>{activeJob.address}</Text>
              <Text style={styles.cityText}>
                {activeJob.city}, {activeJob.state} {activeJob.zip_code}
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.navigateButton} onPress={handleNavigate}>
            <Ionicons name="navigate" size={20} color={COLORS.white} />
            <Text style={styles.navigateButtonText}>Open in Maps</Text>
          </TouchableOpacity>
        </View>

        {/* Vehicle Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Customer's Vehicle</Text>
          <View style={styles.vehicleInfo}>
            <Ionicons name="car" size={24} color={COLORS.textSecondary} />
            <View style={styles.vehicleDetails}>
              <Text style={styles.vehicleText}>
                {activeJob.vehicle_year} {activeJob.vehicle_make} {activeJob.vehicle_model}
              </Text>
              <Text style={styles.vehicleColor}>Color: {activeJob.vehicle_color}</Text>
            </View>
          </View>
        </View>

        {/* Notes */}
        {activeJob.additional_notes && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Notes from Customer</Text>
            <Text style={styles.notesText}>{activeJob.additional_notes}</Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          {!isInProgress ? (
            <TouchableOpacity
              style={[styles.primaryButton, styles.startButton]}
              onPress={handleStartService}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="play" size={24} color={COLORS.white} />
                  <Text style={styles.primaryButtonText}>I've Arrived - Start Service</Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.primaryButton, styles.completeButton]}
              onPress={handleCompleteService}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={24} color={COLORS.white} />
                  <Text style={styles.primaryButtonText}>Complete Service</Text>
                </>
              )}
            </TouchableOpacity>
          )}
          
          {!isInProgress && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelJob}
              disabled={actionLoading}
            >
              <Text style={styles.cancelButtonText}>Cancel Job</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  statusAssigned: {
    backgroundColor: COLORS.info,
  },
  statusInProgress: {
    backgroundColor: COLORS.success,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  serviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceInfo: {
    marginLeft: SPACING.md,
  },
  serviceLabel: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  earningsLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  earningsValue: {
    fontWeight: 'bold',
    color: COLORS.accent,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerDetails: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  customerPhone: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  callButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDetails: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  addressText: {
    fontSize: 16,
    color: COLORS.text,
  },
  cityText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  navigateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.sm,
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  navigateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehicleDetails: {
    marginLeft: SPACING.sm,
  },
  vehicleText: {
    fontSize: 16,
    color: COLORS.text,
  },
  vehicleColor: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  notesText: {
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 22,
  },
  actionsContainer: {
    marginTop: SPACING.md,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  startButton: {
    backgroundColor: COLORS.info,
  },
  completeButton: {
    backgroundColor: COLORS.success,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
    marginTop: SPACING.sm,
  },
  cancelButtonText: {
    fontSize: 14,
    color: COLORS.emergency,
    fontWeight: '600',
  },
});
