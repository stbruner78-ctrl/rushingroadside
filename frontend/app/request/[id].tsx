import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
  RefreshControl,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, SPACING, BORDER_RADIUS, SERVICE_TYPES, STATUS_CONFIG } from '../../src/constants/theme';
import { ServiceRequest, useRequestStore } from '../../src/store/requestStore';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function RequestDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { cancelRequest } = useRequestStore();
  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRequest = async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      const response = await axios.get(`${API_URL}/api/requests/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRequest(response.data);
    } catch (error) {
      console.error('Error fetching request:', error);
      Alert.alert('Error', 'Failed to load request details');
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchRequest();
      
      // Poll for updates if request is active
      const interval = setInterval(() => {
        if (request?.status && ['pending', 'assigned', 'in_progress'].includes(request.status)) {
          fetchRequest();
        }
      }, 5000);
      
      return () => clearInterval(interval);
    }, [id])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRequest();
    setRefreshing(false);
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Request',
      'Are you sure you want to cancel this request?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            setIsCancelling(true);
            try {
              await cancelRequest(id as string);
              Alert.alert('Cancelled', 'Your request has been cancelled.');
              router.back();
            } catch (error: any) {
              Alert.alert('Error', error.message);
            } finally {
              setIsCancelling(false);
            }
          },
        },
      ]
    );
  };

  const handleCallDriver = () => {
    if (request?.driver_phone) {
      Linking.openURL(`tel:${request.driver_phone.replace(/[^0-9]/g, '')}`);
    }
  };

  const getServiceInfo = (serviceType: string) => {
    return SERVICE_TYPES.find(s => s.id === serviceType) || {
      id: serviceType,
      label: serviceType,
      icon: 'help-circle-outline',
      color: COLORS.textSecondary,
    };
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  if (!request) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={COLORS.textLight} />
        <Text style={styles.errorText}>Request not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const service = getServiceInfo(request.service_type);
  const statusConfig = STATUS_CONFIG[request.status] || {
    label: request.status,
    color: COLORS.textSecondary,
    bgColor: COLORS.background,
  };
  const isActive = ['pending', 'assigned', 'in_progress'].includes(request.status);
  const canCancel = ['pending', 'assigned'].includes(request.status);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
      >
        {/* Status Card */}
        <View style={[styles.statusCard, { borderLeftColor: statusConfig.color }]}>
          <View style={[styles.statusBadgeLarge, { backgroundColor: statusConfig.bgColor }]}>
            <Text style={[styles.statusTextLarge, { color: statusConfig.color }]}>
              {statusConfig.label}
            </Text>
          </View>
          
          {request.status === 'pending' && (
            <View style={styles.statusMessage}>
              <ActivityIndicator size="small" color={COLORS.warning} />
              <Text style={styles.statusMessageText}>Looking for available drivers...</Text>
            </View>
          )}
          
          {request.eta_minutes && isActive && request.status !== 'pending' && (
            <View style={styles.etaContainer}>
              <Ionicons name="time-outline" size={20} color={COLORS.success} />
              <Text style={styles.etaText}>Estimated arrival: {request.eta_minutes} minutes</Text>
            </View>
          )}
        </View>

        {/* Driver Info */}
        {request.driver_name && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your Driver</Text>
            <View style={styles.driverInfo}>
              <View style={styles.driverAvatar}>
                <Ionicons name="person" size={28} color={COLORS.white} />
              </View>
              <View style={styles.driverDetails}>
                <Text style={styles.driverName}>{request.driver_name}</Text>
                <Text style={styles.driverPhone}>{request.driver_phone}</Text>
              </View>
              <TouchableOpacity style={styles.callButton} onPress={handleCallDriver}>
                <Ionicons name="call" size={24} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Service Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Service Details</Text>
          <View style={styles.serviceInfo}>
            <View style={[styles.serviceIconContainer, { backgroundColor: service.color + '20' }]}>
              <Ionicons name={service.icon as any} size={28} color={service.color} />
            </View>
            <View style={styles.serviceDetails}>
              <Text style={styles.serviceName}>{service.label}</Text>
              <Text style={styles.serviceDate}>{formatDate(request.created_at)}</Text>
            </View>
          </View>
        </View>

        {/* Location */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Location</Text>
          <View style={styles.infoRow}>
            <Ionicons name="location" size={20} color={COLORS.accent} />
            <View style={styles.infoContent}>
              <Text style={styles.infoText}>{request.address}</Text>
              <Text style={styles.infoSubtext}>
                {request.city}, {request.state} {request.zip_code}
              </Text>
            </View>
          </View>
        </View>

        {/* Vehicle Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Vehicle Information</Text>
          <View style={styles.infoRow}>
            <Ionicons name="car" size={20} color={COLORS.accent} />
            <View style={styles.infoContent}>
              <Text style={styles.infoText}>
                {request.vehicle_year} {request.vehicle_make} {request.vehicle_model}
              </Text>
              <Text style={styles.infoSubtext}>Color: {request.vehicle_color}</Text>
            </View>
          </View>
        </View>

        {/* Additional Notes */}
        {request.additional_notes && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Additional Notes</Text>
            <Text style={styles.notesText}>{request.additional_notes}</Text>
          </View>
        )}

        {/* Cancel Button */}
        {canCancel && (
          <TouchableOpacity
            style={[styles.cancelButton, isCancelling && styles.cancelButtonDisabled]}
            onPress={handleCancel}
            disabled={isCancelling}
          >
            {isCancelling ? (
              <ActivityIndicator color={COLORS.emergency} />
            ) : (
              <>
                <Ionicons name="close-circle-outline" size={20} color={COLORS.emergency} />
                <Text style={styles.cancelButtonText}>Cancel Request</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: SPACING.xl,
  },
  errorText: {
    fontSize: 18,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  backButton: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.accent,
    borderRadius: BORDER_RADIUS.md,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  statusCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderLeftWidth: 4,
  },
  statusBadgeLarge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  statusTextLarge: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  statusMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  statusMessageText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  etaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  etaText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.success,
    marginLeft: SPACING.sm,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverDetails: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  driverName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  driverPhone: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  callButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceDetails: {
    marginLeft: SPACING.md,
  },
  serviceName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  serviceDate: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoContent: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  infoText: {
    fontSize: 16,
    color: COLORS.text,
  },
  infoSubtext: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  notesText: {
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 22,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.emergency + '50',
    marginTop: SPACING.sm,
  },
  cancelButtonDisabled: {
    opacity: 0.7,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.emergency,
    marginLeft: SPACING.sm,
  },
});
