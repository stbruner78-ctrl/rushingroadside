import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/authStore';
import { useRequestStore, ServiceRequest } from '../../src/store/requestStore';
import { COLORS, SPACING, BORDER_RADIUS, SERVICE_TYPES, STATUS_CONFIG, SERVICE_PRICE } from '../../src/constants/theme';

export default function HomeScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { activeRequest, fetchActiveRequest, isLoading } = useRequestStore();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchActiveRequest();
      
      // Poll for updates if there's an active request
      const interval = setInterval(() => {
        fetchActiveRequest();
      }, 5000);
      
      return () => clearInterval(interval);
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchActiveRequest();
    setRefreshing(false);
  };

  const handleServiceSelect = (serviceType: string) => {
    if (activeRequest) {
      router.push(`/request/${activeRequest.id}`);
    } else {
      router.push({ pathname: '/request/new', params: { serviceType } });
    }
  };

  const getServiceLabel = (serviceType: string) => {
    const service = SERVICE_TYPES.find(s => s.id === serviceType);
    return service?.label || serviceType;
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
      >
        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeText}>Hello, {user?.name?.split(' ')[0] || 'there'}!</Text>
          <Text style={styles.welcomeSubtext}>How can we help you today?</Text>
        </View>

        {/* Active Request Card */}
        {activeRequest && (
          <TouchableOpacity
            style={styles.activeRequestCard}
            onPress={() => router.push(`/request/${activeRequest.id}`)}
          >
            <View style={styles.activeRequestHeader}>
              <View style={[
                styles.statusBadge,
                { backgroundColor: STATUS_CONFIG[activeRequest.status]?.bgColor || COLORS.background }
              ]}>
                <Text style={[
                  styles.statusText,
                  { color: STATUS_CONFIG[activeRequest.status]?.color || COLORS.text }
                ]}>
                  {STATUS_CONFIG[activeRequest.status]?.label || activeRequest.status}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </View>
            
            <Text style={styles.activeRequestTitle}>{getServiceLabel(activeRequest.service_type)}</Text>
            <Text style={styles.activeRequestAddress}>{activeRequest.address}</Text>
            
            {activeRequest.driver_name && (
              <View style={styles.driverInfo}>
                <Ionicons name="person-circle" size={24} color={COLORS.accent} />
                <View style={styles.driverDetails}>
                  <Text style={styles.driverName}>{activeRequest.driver_name}</Text>
                  {activeRequest.eta_minutes && (
                    <Text style={styles.etaText}>ETA: {activeRequest.eta_minutes} min</Text>
                  )}
                </View>
              </View>
            )}
          </TouchableOpacity>
        )}

        {/* Services Section */}
        <View style={styles.servicesSection}>
          <Text style={styles.sectionTitle}>
            {activeRequest ? 'View Active Request' : 'Select a Service'}
          </Text>
          
          <View style={styles.servicesGrid}>
            {SERVICE_TYPES.map((service) => (
              <TouchableOpacity
                key={service.id}
                style={[
                  styles.serviceCard,
                  activeRequest && styles.serviceCardDisabled
                ]}
                onPress={() => handleServiceSelect(service.id)}
              >
                <View style={[styles.serviceIconContainer, { backgroundColor: service.color + '20' }]}>
                  <Ionicons name={service.icon as any} size={32} color={service.color} />
                </View>
                <Text style={styles.serviceLabel}>{service.label}</Text>
                <Text style={styles.serviceDescription}>{service.description}</Text>
                <Text style={styles.servicePrice}>${SERVICE_PRICE}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Emergency Contact */}
        <View style={styles.emergencySection}>
          <View style={styles.emergencyCard}>
            <Ionicons name="call" size={24} color={COLORS.emergency} />
            <View style={styles.emergencyTextContainer}>
              <Text style={styles.emergencyTitle}>Emergency?</Text>
              <Text style={styles.emergencySubtext}>Call 911 for life-threatening emergencies</Text>
            </View>
          </View>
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
  },
  welcomeSection: {
    marginBottom: SPACING.lg,
  },
  welcomeText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  welcomeSubtext: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  activeRequestCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.accent,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  activeRequestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  activeRequestTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  activeRequestAddress: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  driverDetails: {
    marginLeft: SPACING.sm,
  },
  driverName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  etaText: {
    fontSize: 13,
    color: COLORS.success,
    fontWeight: '500',
  },
  servicesSection: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  serviceCard: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  serviceCardDisabled: {
    opacity: 0.6,
  },
  serviceIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  serviceLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
  },
  serviceDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginTop: SPACING.xs,
  },
  emergencySection: {
    marginTop: SPACING.sm,
  },
  emergencyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.emergencyLight + '20',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.emergency + '30',
  },
  emergencyTextContainer: {
    marginLeft: SPACING.md,
  },
  emergencyTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.emergency,
  },
  emergencySubtext: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
