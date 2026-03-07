export const COLORS = {
  // Primary colors - Rushing Roadside inspired
  primary: '#1a1a2e',
  primaryLight: '#2d2d44',
  accent: '#f59e0b',
  accentLight: '#fbbf24',
  accentDark: '#d97706',
  
  // Alert/Emergency colors
  emergency: '#ef4444',
  emergencyLight: '#f87171',
  
  // Status colors
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  
  // Neutral colors
  white: '#ffffff',
  background: '#f8fafc',
  card: '#ffffff',
  border: '#e2e8f0',
  
  // Text colors
  text: '#1e293b',
  textSecondary: '#64748b',
  textLight: '#94a3b8',
  textWhite: '#ffffff',
  
  // Service type colors
  flatTire: '#3b82f6',
  jumpStart: '#10b981',
  fuelDelivery: '#f59e0b',
  lockout: '#8b5cf6',
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER_RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const SERVICE_TYPES = [
  {
    id: 'flat_tire',
    label: 'Flat Tire',
    icon: 'car-outline',
    color: COLORS.flatTire,
    description: 'Tire change assistance',
  },
  {
    id: 'jump_start',
    label: 'Jump Start',
    icon: 'flash-outline',
    color: COLORS.jumpStart,
    description: 'Battery boost service',
  },
  {
    id: 'fuel_delivery',
    label: 'Fuel Delivery',
    icon: 'water-outline',
    color: COLORS.fuelDelivery,
    description: 'Emergency fuel delivery',
  },
  {
    id: 'lockout',
    label: 'Lockout',
    icon: 'key-outline',
    color: COLORS.lockout,
    description: 'Locked out assistance',
  },
];

export const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  pending: {
    label: 'Finding Driver',
    color: COLORS.warning,
    bgColor: '#fef3c7',
  },
  assigned: {
    label: 'Driver Assigned',
    color: COLORS.info,
    bgColor: '#dbeafe',
  },
  in_progress: {
    label: 'In Progress',
    color: COLORS.success,
    bgColor: '#d1fae5',
  },
  completed: {
    label: 'Completed',
    color: COLORS.success,
    bgColor: '#d1fae5',
  },
  cancelled: {
    label: 'Cancelled',
    color: COLORS.textSecondary,
    bgColor: '#f1f5f9',
  },
};
