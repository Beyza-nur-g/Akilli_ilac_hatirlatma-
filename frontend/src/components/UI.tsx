import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, shadows, typography } from '../theme';

// AppCard Component
interface AppCardProps {
  children: React.ReactNode;
  style?: any;
  onPress?: () => void;
  variant?: 'default' | 'outlined' | 'elevated';
}

export const AppCard: React.FC<AppCardProps> = ({ 
  children, 
  style, 
  onPress, 
  variant = 'default' 
}) => {
  const cardStyle = [
    styles.card,
    variant === 'outlined' && styles.cardOutlined,
    variant === 'elevated' && styles.cardElevated,
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} style={cardStyle} activeOpacity={0.7}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={cardStyle}>{children}</View>;
};

// Button Component
interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  fullWidth = false,
}) => {
  const buttonStyles = [
    styles.button,
    size === 'sm' && styles.buttonSm,
    size === 'lg' && styles.buttonLg,
    variant === 'primary' && styles.buttonPrimary,
    variant === 'secondary' && styles.buttonSecondary,
    variant === 'danger' && styles.buttonDanger,
    variant === 'outline' && styles.buttonOutline,
    variant === 'ghost' && styles.buttonGhost,
    disabled && styles.buttonDisabled,
    fullWidth && styles.buttonFullWidth,
  ];

  const textStyles = [
    styles.buttonText,
    variant === 'outline' && styles.buttonTextOutline,
    variant === 'ghost' && styles.buttonTextGhost,
  ];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={buttonStyles}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? colors.primary : colors.white} />
      ) : (
        <>
          {icon && (
            <Ionicons
              name={icon}
              size={size === 'sm' ? 16 : size === 'lg' ? 24 : 20}
              color={variant === 'outline' || variant === 'ghost' ? colors.primary : colors.white}
              style={{ marginRight: spacing.sm }}
            />
          )}
          <Text style={textStyles}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

// IconButton Component
interface IconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
  backgroundColor?: string;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onPress,
  size = 'md',
  color = colors.primary,
  backgroundColor = 'transparent',
}) => {
  const iconSize = size === 'sm' ? 20 : size === 'lg' ? 32 : 24;
  const buttonSize = size === 'sm' ? 32 : size === 'lg' ? 48 : 40;

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.iconButton, { backgroundColor, width: buttonSize, height: buttonSize }]}
      activeOpacity={0.7}
    >
      <Ionicons name={icon} size={iconSize} color={color} />
    </TouchableOpacity>
  );
};

// Chip Component
interface ChipProps {
  label: string;
  onPress?: () => void;
  variant?: 'filled' | 'outlined';
  color?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onDelete?: () => void;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  onPress,
  variant = 'filled',
  color = colors.primary,
  icon,
  onDelete,
}) => {
  const chipStyles = [
    styles.chip,
    variant === 'filled' && { backgroundColor: color + '20' },
    variant === 'outlined' && { borderColor: color, borderWidth: 1 },
  ];

  const ChipContent = (
    <>
      {icon && <Ionicons name={icon} size={16} color={color} style={{ marginRight: 4 }} />}
      <Text style={[styles.chipText, { color }]}>{label}</Text>
      {onDelete && (
        <TouchableOpacity onPress={onDelete} style={{ marginLeft: 4 }}>
          <Ionicons name="close-circle" size={16} color={color} />
        </TouchableOpacity>
      )}
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} style={chipStyles} activeOpacity={0.7}>
        {ChipContent}
      </TouchableOpacity>
    );
  }

  return <View style={chipStyles}>{ChipContent}</View>;
};

// Badge Component
interface BadgeProps {
  children: React.ReactNode;
  count?: number;
  color?: string;
  showZero?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  count,
  color = colors.error,
  showZero = false,
}) => {
  const shouldShow = count !== undefined && (count > 0 || showZero);

  return (
    <View style={styles.badgeContainer}>
      {children}
      {shouldShow && (
        <View style={[styles.badge, { backgroundColor: color }]}>
          <Text style={styles.badgeText}>{count! > 99 ? '99+' : count}</Text>
        </View>
      )}
    </View>
  );
};

// EmptyState Component
interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyStateIconContainer}>
        <Ionicons name={icon} size={64} color={colors.gray400} />
      </View>
      <Text style={styles.emptyStateTitle}>{title}</Text>
      {description && <Text style={styles.emptyStateDescription}>{description}</Text>}
      {actionLabel && onAction && (
        <Button title={actionLabel} onPress={onAction} variant="primary" size="md" />
      )}
    </View>
  );
};

// Skeleton Component
export const Skeleton: React.FC<{ width?: number | string; height?: number; style?: any }> = ({
  width = '100%',
  height = 20,
  style,
}) => {
  return <View style={[styles.skeleton, { width, height }, style]} />;
};

const styles = StyleSheet.create({
  // Card Styles
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    ...shadows.md,
  },
  cardOutlined: {
    borderWidth: 1,
    borderColor: colors.gray300,
    ...shadows.sm,
  },
  cardElevated: {
    ...shadows.lg,
  },

  // Button Styles
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    minHeight: 48,
  },
  buttonSm: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 36,
  },
  buttonLg: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    minHeight: 56,
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
  },
  buttonSecondary: {
    backgroundColor: colors.secondary,
  },
  buttonDanger: {
    backgroundColor: colors.error,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  buttonGhost: {
    backgroundColor: 'transparent',
  },
  buttonDisabled: {
    backgroundColor: colors.gray400,
  },
  buttonFullWidth: {
    width: '100%',
  },
  buttonText: {
    ...typography.button,
    color: colors.white,
  },
  buttonTextOutline: {
    color: colors.primary,
  },
  buttonTextGhost: {
    color: colors.primary,
  },

  // IconButton Styles
  iconButton: {
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Chip Styles
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.round,
  },
  chipText: {
    ...typography.body2,
    fontWeight: '600',
  },

  // Badge Styles
  badgeContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },

  // EmptyState Styles
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyStateIconContainer: {
    marginBottom: spacing.lg,
  },
  emptyStateTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  emptyStateDescription: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },

  // Skeleton Styles
  skeleton: {
    backgroundColor: colors.gray200,
    borderRadius: borderRadius.sm,
  },
});
