import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Switch,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/authStore';
import { useDriverStore } from '../../src/store/driverStore';
import { COLORS, SPACING, BORDER_RADIUS, SERVICE_PRICE } from '../../src/constants/theme';

export default function DriverDashboard() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const {
    profile,
    stats,
    assignedRequests,
    fetchProfile,
    fetchStats,
    fetchAssignedRequests,
    toggleAvailability,
  } = useDriverStore();
  const [refreshing, setRefreshing] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
      fetchStats();
      fetchAssignedRequests();
      
      const interval = setInterval(() => {
        fetchStats();
        fetchAssignedRequests();
      }, 10000);
      
      return () => clearInterval(interval);
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchProfile(), fetchStats(), fetchAssignedRequests()]);
    setRefreshing(false);
  };

  const handleToggleAvailability = async (value: boolean) => {
    if (!profile?.vehicle_make) {
      Alert.alert('Setup Required', 'Please complete your vehicle information before going online.', [
        { text: 'Later', style: 'cancel' },
        { text: 'Setup Now', onPress: () => router.push('/(driver)/settings') },
      ]);
      return;
    }
    
    setIsToggling(true);
    try {
      await toggleAvailability(value);
    } catch (error) {
      Alert.alert('Error', 'Failed to update availability');
    } finally {
      setIsToggling(false);
    }
  };

  const activeJob = assignedRequests.find(r => ['assigned', 'accepted', 'in_progress'].includes(r.status));

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
      >
        {/* Status Card */}
        <View style={[styles.statusCard, stats?.is_available ? styles.statusOnline : styles.statusOffline]}>
          <View style={styles.statusHeader}>
            <View>
              <Text style={styles.statusLabel}>
                {stats?.is_available ? 'You are Online' : 'You are Offline'}
              </Text>
              <Text style={styles.statusSubtext}>
                {stats?.is_available ? 'Ready to accept jobs' : 'Go online to start earning'}
              </Text>
            </View>
            <Switch
              value={stats?.is_available || false}
              onValueChange={handleToggleAvailability}
              disabled={isToggling}
              trackColor={{ false: COLORS.textLight, true: COLORS.accentLight }}
              thumbColor={stats?.is_available ? COLORS.accent : COLORS.white}
            />
          </View>
        </View>

        {/* Active Job Alert */}
        {activeJob && (
          <TouchableOpacity
            style={styles.activeJobCard}
            onPress={() => router.push('/(driver)/active')}
          >
            <View style={styles.activeJobHeader}>
              <Ionicons name="alert-circle" size={24} color={COLORS.white} />
              <Text style={styles.activeJobTitle}>Active Job</Text>
            </View>
            <Text style={styles.activeJobAddress}>{activeJob.address}</Text>
            <View style={styles.activeJobFooter}>
              <Text style={styles.activeJobStatus}>
                {activeJob.status === 'in_progress' ? 'Service In Progress' : 'Tap to view details'}
              </Text>
              <Ionicons name="chevron-forward" size={20} color={COLORS.white} />
            </View>
          </TouchableOpacity>
        )}

        {/* Today's Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Summary</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Ionicons name="checkmark-circle" size={28} color={COLORS.success} />
              <Text style={styles.statValue}>{stats?.today_completed || 0}</Text>
              <Text style={styles.statLabel}>Jobs Completed</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="cash" size={28} color={COLORS.accent} />
              <Text style={styles.statValue}>${stats?.today_earnings || 0}</Text>
              <Text style={styles.statLabel}>Earned Today</Text>
            </View>
          </View>
        </View>

        {/* Overall Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overall Performance</Text>
          <View style={styles.overallStats}>
            <View style={styles.overallStatItem}>
              <Text style={styles.overallStatValue}>{stats?.completed_jobs || 0}</Text>
              <Text style={styles.overallStatLabel}>Total Jobs</Text>
            </View>
            <View style={styles.overallStatDivider} />
            <View style={styles.overallStatItem}>
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={18} color={COLORS.accent} />
                <Text style={styles.overallStatValue}>{stats?.rating?.toFixed(1) || '5.0'}</Text>
              </View>
              <Text style={styles.overallStatLabel}>Rating</Text>
            </View>
            <View style={styles.overallStatDivider} />
            <View style={styles.overallStatItem}>
              <Text style={styles.overallStatValue}>${SERVICE_PRICE}</Text>
              <Text style={styles.overallStatLabel}>Per Job</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/(driver)/requests')}
            >
              <Ionicons name="list" size={24} color={COLORS.accent} />
              <Text style={styles.actionLabel}>View Jobs</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/(driver)/earnings')}
            >
              <Ionicons name="stats-chart" size={24} color={COLORS.accent} />
              <Text style={styles.actionLabel}>Earnings</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/(driver)/settings')}
            >
              <Ionicons name="car" size={24} color={COLORS.accent} />
              <Text style={styles.actionLabel}>Vehicle</Text>
            </TouchableOpacity>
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
  statusCard: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  statusOnline: {
    backgroundColor: COLORS.success,
  },
  statusOffline: {
    backgroundColor: COLORS.textSecondary,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  statusSubtext: {
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.9,
    marginTop: 2,
  },
  activeJobCard: {
    backgroundColor: COLORS.accent,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  activeJobHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  activeJobTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
    marginLeft: SPACING.sm,
  },
  activeJobAddress: {
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.9,
  },
  activeJobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  activeJobStatus: {
    fontSize: 13,
    color: COLORS.white,
    fontWeight: '500',
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.sm,
  },
  statLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  overallStats: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  overallStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  overallStatDivider: {
    width: 1,
    backgroundColor: COLORS.border,
  },
  overallStatValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  overallStatLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  actionButton: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
  },
  actionLabel: {
    fontSize: 13,
    color: COLORS.text,
    marginTop: SPACING.sm,
    fontWeight: '500',
  },
});
