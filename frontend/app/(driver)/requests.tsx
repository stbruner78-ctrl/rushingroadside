import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useDriverStore, ServiceRequest } from '../../src/store/driverStore';
import { COLORS, SPACING, BORDER_RADIUS, SERVICE_TYPES, SERVICE_PRICE } from '../../src/constants/theme';

export default function DriverRequests() {
  const { availableRequests, stats, fetchAvailableRequests, acceptRequest, isLoading } = useDriverStore();
  const [refreshing, setRefreshing] = useState(false);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [etaMinutes, setEtaMinutes] = useState('15');
  const [isAccepting, setIsAccepting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchAvailableRequests();
      
      const interval = setInterval(() => {
        fetchAvailableRequests();
      }, 10000);
      
      return () => clearInterval(interval);
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAvailableRequests();
    setRefreshing(false);
  };

  const handleAcceptPress = (request: ServiceRequest) => {
    if (!stats?.is_available) {
      Alert.alert('Offline', 'You must be online to accept jobs. Go to Dashboard to toggle availability.');
      return;
    }
    setSelectedRequest(request);
    setEtaMinutes('15');
    setShowAcceptModal(true);
  };

  const handleAcceptConfirm = async () => {
    if (!selectedRequest) return;
    
    const eta = parseInt(etaMinutes, 10);
    if (isNaN(eta) || eta < 5 || eta > 60) {
      Alert.alert('Invalid ETA', 'Please enter an ETA between 5 and 60 minutes');
      return;
    }
    
    setIsAccepting(true);
    try {
      await acceptRequest(selectedRequest.id, eta);
      setShowAcceptModal(false);
      Alert.alert('Success', 'Job accepted! Navigate to "Active Job" tab to manage.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to accept job');
    } finally {
      setIsAccepting(false);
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

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const renderRequestItem = ({ item }: { item: ServiceRequest }) => {
    const service = getServiceInfo(item.service_type);
    
    return (
      <View style={styles.requestCard}>
        <View style={styles.requestHeader}>
          <View style={[styles.serviceIcon, { backgroundColor: service.color + '20' }]}>
            <Ionicons name={service.icon as any} size={24} color={service.color} />
          </View>
          <View style={styles.requestInfo}>
            <Text style={styles.serviceLabel}>{service.label}</Text>
            <Text style={styles.requestTime}>{formatTime(item.created_at)}</Text>
          </View>
          <View style={styles.priceTag}>
            <Text style={styles.priceText}>${SERVICE_PRICE}</Text>
          </View>
        </View>
        
        <View style={styles.requestDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="location" size={18} color={COLORS.accent} />
            <Text style={styles.detailText}>
              {item.address}, {item.city}, {item.state} {item.zip_code}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="car" size={18} color={COLORS.textSecondary} />
            <Text style={styles.detailText}>
              {item.vehicle_year} {item.vehicle_make} {item.vehicle_model} ({item.vehicle_color})
            </Text>
          </View>
          
          {item.additional_notes && (
            <View style={styles.detailRow}>
              <Ionicons name="document-text" size={18} color={COLORS.textSecondary} />
              <Text style={styles.detailText} numberOfLines={2}>{item.additional_notes}</Text>
            </View>
          )}
        </View>
        
        <TouchableOpacity
          style={styles.acceptButton}
          onPress={() => handleAcceptPress(item)}
        >
          <Text style={styles.acceptButtonText}>Accept Job</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="car-outline" size={64} color={COLORS.textLight} />
      <Text style={styles.emptyTitle}>No Available Jobs</Text>
      <Text style={styles.emptySubtext}>
        {stats?.is_available
          ? 'New jobs will appear here. Pull down to refresh.'
          : 'Go online to see available jobs.'}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      {!stats?.is_available && (
        <View style={styles.offlineBanner}>
          <Ionicons name="information-circle" size={20} color={COLORS.white} />
          <Text style={styles.offlineBannerText}>You are offline. Go to Dashboard to start accepting jobs.</Text>
        </View>
      )}
      
      <FlatList
        data={availableRequests}
        renderItem={renderRequestItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          availableRequests.length === 0 && styles.emptyListContent,
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />
      
      {/* Accept Modal */}
      <Modal visible={showAcceptModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Accept Job</Text>
              <TouchableOpacity onPress={() => setShowAcceptModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            
            {selectedRequest && (
              <View style={styles.modalBody}>
                <View style={styles.modalJobInfo}>
                  <Text style={styles.modalJobTitle}>
                    {getServiceInfo(selectedRequest.service_type).label}
                  </Text>
                  <Text style={styles.modalJobAddress}>
                    {selectedRequest.address}, {selectedRequest.city}
                  </Text>
                </View>
                
                <Text style={styles.etaLabel}>Estimated Time of Arrival (minutes)</Text>
                <TextInput
                  style={styles.etaInput}
                  value={etaMinutes}
                  onChangeText={setEtaMinutes}
                  keyboardType="number-pad"
                  placeholder="15"
                  placeholderTextColor={COLORS.textLight}
                />
                
                <View style={styles.earningsInfo}>
                  <Text style={styles.earningsLabel}>You'll earn:</Text>
                  <Text style={styles.earningsValue}>${SERVICE_PRICE}</Text>
                </View>
              </View>
            )}
            
            <TouchableOpacity
              style={[styles.confirmButton, isAccepting && styles.confirmButtonDisabled]}
              onPress={handleAcceptConfirm}
              disabled={isAccepting}
            >
              {isAccepting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.confirmButtonText}>Confirm & Accept</Text>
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
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.textSecondary,
    padding: SPACING.sm,
    gap: SPACING.sm,
  },
  offlineBannerText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.white,
  },
  listContent: {
    padding: SPACING.md,
  },
  emptyListContent: {
    flex: 1,
  },
  requestCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  requestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  serviceLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  requestTime: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  priceTag: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
  },
  priceText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  requestDetails: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  acceptButton: {
    backgroundColor: COLORS.accent,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  acceptButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    fontSize: 20,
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
  modalJobInfo: {
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
  },
  modalJobTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  modalJobAddress: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  etaLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  etaInput: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: 18,
    color: COLORS.text,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  earningsInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  earningsLabel: {
    fontSize: 16,
    color: COLORS.text,
  },
  earningsValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.accent,
  },
  confirmButton: {
    backgroundColor: COLORS.success,
    margin: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    opacity: 0.7,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
});
