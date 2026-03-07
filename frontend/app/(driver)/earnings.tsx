import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  FlatList,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useDriverStore, ServiceRequest } from '../../src/store/driverStore';
import { COLORS, SPACING, BORDER_RADIUS, SERVICE_TYPES, SERVICE_PRICE } from '../../src/constants/theme';

export default function DriverEarnings() {
  const { stats, historyRequests, fetchStats, fetchHistoryRequests } = useDriverStore();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchStats();
      fetchHistoryRequests();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchStats(), fetchHistoryRequests()]);
    setRefreshing(false);
  };

  const completedJobs = historyRequests.filter(r => r.status === 'completed');
  const totalEarnings = completedJobs.length * SERVICE_PRICE;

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
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const renderHistoryItem = ({ item }: { item: ServiceRequest }) => {
    const service = getServiceInfo(item.service_type);
    const isCompleted = item.status === 'completed';
    
    return (
      <View style={styles.historyCard}>
        <View style={styles.historyHeader}>
          <View style={[styles.serviceIcon, { backgroundColor: service.color + '20' }]}>
            <Ionicons name={service.icon as any} size={20} color={service.color} />
          </View>
          <View style={styles.historyInfo}>
            <Text style={styles.historyTitle}>{service.label}</Text>
            <Text style={styles.historyDate}>{formatDate(item.created_at)}</Text>
          </View>
          {isCompleted ? (
            <Text style={styles.earningAmount}>+${SERVICE_PRICE}</Text>
          ) : (
            <Text style={styles.cancelledText}>Cancelled</Text>
          )}
        </View>
        <Text style={styles.historyAddress} numberOfLines={1}>
          {item.address}, {item.city}
        </Text>
      </View>
    );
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
        {/* Earnings Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Earnings</Text>
          <Text style={styles.summaryValue}>${totalEarnings}</Text>
          <Text style={styles.summarySubtext}>
            From {completedJobs.length} completed job{completedJobs.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="today" size={24} color={COLORS.accent} />
            <Text style={styles.statValue}>${stats?.today_earnings || 0}</Text>
            <Text style={styles.statLabel}>Today</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-done" size={24} color={COLORS.success} />
            <Text style={styles.statValue}>{stats?.today_completed || 0}</Text>
            <Text style={styles.statLabel}>Jobs Today</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="star" size={24} color={COLORS.warning} />
            <Text style={styles.statValue}>{stats?.rating?.toFixed(1) || '5.0'}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>

        {/* Earnings Per Job */}
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={24} color={COLORS.info} />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Earnings Per Job</Text>
            <Text style={styles.infoText}>
              You earn ${SERVICE_PRICE} for each completed service, regardless of the service type.
            </Text>
          </View>
        </View>

        {/* Job History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Jobs</Text>
          {historyRequests.length > 0 ? (
            historyRequests.slice(0, 20).map((item) => (
              <View key={item.id}>
                {renderHistoryItem({ item })}
              </View>
            ))
          ) : (
            <View style={styles.emptyHistory}>
              <Ionicons name="document-text-outline" size={48} color={COLORS.textLight} />
              <Text style={styles.emptyText}>No job history yet</Text>
              <Text style={styles.emptySubtext}>Complete jobs to see your earnings history</Text>
            </View>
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
  },
  summaryCard: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  summaryValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: COLORS.white,
    marginVertical: SPACING.xs,
  },
  summarySubtext: {
    fontSize: 14,
    color: COLORS.accentLight,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.xs,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.info + '15',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  infoContent: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.info,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  section: {
    marginTop: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  historyCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  historyDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  earningAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.success,
  },
  cancelledText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  historyAddress: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  emptyHistory: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: SPACING.sm,
  },
  emptySubtext: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
});
