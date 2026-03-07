export const COLORS = {
  // Primary colors - Rushing Roadside Green & White
  primary: '#1B5E20',
  primaryLight: '#2E7D32',
  primaryDark: '#0D3B12',
  accent: '#4CAF50',
  accentLight: '#81C784',
  accentDark: '#388E3C',
  
  // Alert/Emergency colors
  emergency: '#ef4444',
  emergencyLight: '#f87171',
  
  // Status colors
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#ef4444',
  info: '#2196F3',
  
  // Neutral colors
  white: '#ffffff',
  background: '#f5f5f5',
  card: '#ffffff',
  border: '#e0e0e0',
  
  // Text colors
  text: '#1e293b',
  textSecondary: '#64748b',
  textLight: '#94a3b8',
  textWhite: '#ffffff',
  
  // Service type colors
  flatTire: '#1B5E20',
  jumpStart: '#4CAF50',
  fuelDelivery: '#FF9800',
  lockout: '#2196F3',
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

export const SERVICE_PRICE = 85; // $85 per service

export const SERVICE_TYPES = [
  {
    id: 'flat_tire',
    label: 'Flat Tire',
    icon: 'car-outline',
    color: COLORS.flatTire,
    description: 'Tire change assistance',
    price: SERVICE_PRICE,
  },
  {
    id: 'jump_start',
    label: 'Jump Start',
    icon: 'flash-outline',
    color: COLORS.jumpStart,
    description: 'Battery boost service',
    price: SERVICE_PRICE,
  },
  {
    id: 'fuel_delivery',
    label: 'Fuel Delivery',
    icon: 'water-outline',
    color: COLORS.fuelDelivery,
    description: 'Emergency fuel delivery',
    price: SERVICE_PRICE,
  },
  {
    id: 'lockout',
    label: 'Lockout',
    icon: 'key-outline',
    color: COLORS.lockout,
    description: 'Locked out assistance',
    price: SERVICE_PRICE,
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
