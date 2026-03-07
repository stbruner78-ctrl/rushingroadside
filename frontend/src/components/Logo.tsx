import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../constants/theme';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  showText?: boolean;
  variant?: 'light' | 'dark';
}

export const RushingRoadsideLogo: React.FC<LogoProps> = ({ 
  size = 'medium', 
  showText = true,
  variant = 'light'
}) => {
  const dimensions = {
    small: { icon: 50, titleSize: 20, subtitleSize: 14 },
    medium: { icon: 80, titleSize: 32, subtitleSize: 22 },
    large: { icon: 100, titleSize: 40, subtitleSize: 28 },
  };

  const { icon, titleSize, subtitleSize } = dimensions[size];
  const textColor = variant === 'light' ? COLORS.white : COLORS.primary;
  const accentColor = variant === 'light' ? COLORS.accentLight : COLORS.accent;

  return (
    <View style={styles.container}>
      {/* Logo Icon */}
      <View style={[styles.iconContainer, { width: icon, height: icon }]}>
        <Svg width={icon} height={icon} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="roadGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#81C784" />
              <Stop offset="100%" stopColor="#4CAF50" />
            </LinearGradient>
            <LinearGradient id="carGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#E8F5E9" />
            </LinearGradient>
          </Defs>
          
          {/* Background Circle */}
          <Circle cx="50" cy="50" r="48" fill="url(#roadGradient)" />
          
          {/* Road */}
          <Path
            d="M25 70 L40 40 L50 35 L60 40 L75 70"
            fill="none"
            stroke="#1B5E20"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          
          {/* Road Center Lines */}
          <Path
            d="M50 65 L50 58"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <Path
            d="M50 52 L50 45"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          
          {/* Car Body */}
          <G>
            {/* Car main body */}
            <Path
              d="M35 55 L38 48 L45 45 L55 45 L62 48 L65 55 L65 62 L35 62 Z"
              fill="url(#carGradient)"
            />
            {/* Car roof */}
            <Path
              d="M42 45 L44 38 L56 38 L58 45"
              fill="url(#carGradient)"
            />
            {/* Windows */}
            <Path
              d="M44 45 L45 40 L50 40 L50 45"
              fill="#1B5E20"
              opacity="0.6"
            />
            <Path
              d="M50 45 L50 40 L55 40 L56 45"
              fill="#1B5E20"
              opacity="0.6"
            />
            {/* Wheels */}
            <Circle cx="40" cy="62" r="5" fill="#1B5E20" />
            <Circle cx="40" cy="62" r="2" fill="#FFFFFF" />
            <Circle cx="60" cy="62" r="5" fill="#1B5E20" />
            <Circle cx="60" cy="62" r="2" fill="#FFFFFF" />
            {/* Headlights */}
            <Circle cx="36" cy="55" r="2" fill="#FFEB3B" />
            <Circle cx="64" cy="55" r="2" fill="#FFEB3B" />
          </G>
          
          {/* Speed Lines */}
          <Path
            d="M20 50 L28 50"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.8"
          />
          <Path
            d="M18 56 L25 56"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.6"
          />
          <Path
            d="M22 44 L28 44"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.6"
          />
        </Svg>
      </View>

      {/* Logo Text */}
      {showText && (
        <View style={styles.textContainer}>
          <Text style={[styles.title, { fontSize: titleSize, color: textColor }]}>
            Rushing
          </Text>
          <Text style={[styles.subtitle, { fontSize: subtitleSize, color: accentColor }]}>
            Roadside
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 12,
  },
  textContainer: {
    alignItems: 'center',
  },
  title: {
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  subtitle: {
    fontWeight: '300',
    marginTop: -4,
    letterSpacing: 2,
  },
});

export default RushingRoadsideLogo;
