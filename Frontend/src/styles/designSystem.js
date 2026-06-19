/**
 * GoBright Design System
 * Centralized design tokens for consistent styling across the application
 * Includes colors, typography, spacing, shadows, borders, and component styles
 */

export const colors = {
  // Primary and Secondary
  primary: '#e32028',
  secondary: '#171717',

  // Accent Colors
  accent: {
    orange: '#ff7a18',
    blue: '#2563eb',
    green: '#16a34a',
    red: '#dc2626',
    yellow: '#eab308',
    purple: '#9333ea',
  },

  // Neutrals
  neutral: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  },

  // Semantic Colors
  success: '#16a34a',
  warning: '#eab308',
  error: '#dc2626',
  info: '#2563eb',

  // Status Colors
  status: {
    pending: '#eab308',
    in_progress: '#2563eb',
    completed: '#16a34a',
    failed: '#dc2626',
    assigned: '#9333ea',
    follow_up: '#ff7a18',
    converted: '#16a34a',
    lost: '#ef4444',
  },

  // Background & Surface
  background: '#f9fafb',
  surface: '#ffffff',
  border: '#e5e7eb',
  hover: '#f3f4f6',
  disabled: '#f3f4f6',

  // Text Colors
  text: {
    primary: '#111827',
    secondary: '#6b7280',
    tertiary: '#9ca3af',
    inverse: '#ffffff',
    disabled: '#d1d5db',
  },
};

export const typography = {
  // Font Families
  fontFamily: {
    base: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
    heading: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
    mono: '"Courier New", monospace',
  },

  // Font Sizes
  fontSize: {
    xs: '12px',
    sm: '13px',
    base: '14px',
    lg: '16px',
    xl: '18px',
    '2xl': '20px',
    '3xl': '24px',
    '4xl': '28px',
    '5xl': '32px',
  },

  // Font Weights
  fontWeight: {
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 900,
  },

  // Line Heights
  lineHeight: {
    tight: '1.2',
    normal: '1.5',
    relaxed: '1.7',
    loose: '2',
  },

  // Letter Spacing
  letterSpacing: {
    tight: '-0.02em',
    normal: '0',
    wide: '0.025em',
    wider: '0.05em',
    widest: '0.1em',
  },
};

export const spacing = {
  0: '0',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
  20: '80px',
  24: '96px',
};

export const shadows = {
  none: 'none',
  xs: '0 1px 2px 0 rgba(15, 23, 42, 0.05)',
  sm: '0 2px 4px 0 rgba(15, 23, 42, 0.1)',
  base: '0 4px 6px 0 rgba(15, 23, 42, 0.1)',
  md: '0 8px 12px 0 rgba(15, 23, 42, 0.1)',
  lg: '0 12px 16px 0 rgba(15, 23, 42, 0.12)',
  xl: '0 16px 24px 0 rgba(15, 23, 42, 0.14)',
  '2xl': '0 20px 32px 0 rgba(15, 23, 42, 0.16)',
  '3xl': '0 24px 48px 0 rgba(15, 23, 42, 0.18)',
};

export const borderRadius = {
  none: '0',
  xs: '2px',
  sm: '4px',
  base: '6px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  '2xl': '20px',
  '3xl': '24px',
  full: '9999px',
};

export const borders = {
  none: 'none',
  thin: `1px solid ${colors.border}`,
  base: `2px solid ${colors.border}`,
  bold: `3px solid ${colors.border}`,
};

export const transitions = {
  fast: '150ms ease-in-out',
  base: '250ms ease-in-out',
  slow: '350ms ease-in-out',
};

/**
 * Component Styles
 */
export const componentStyles = {
  // Button Styles
  button: {
    base: {
      padding: `${spacing[2]} ${spacing[4]}`,
      borderRadius: borderRadius.md,
      fontSize: typography.fontSize.sm,
      fontWeight: typography.fontWeight.semibold,
      border: 'none',
      cursor: 'pointer',
      transition: transitions.base,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing[2],
    },
    primary: {
      backgroundColor: colors.primary,
      color: colors.text.inverse,
      boxShadow: shadows.sm,
      ':hover': {
        backgroundColor: '#cc1a22',
        boxShadow: shadows.md,
      },
      ':active': {
        backgroundColor: '#b31620',
      },
      ':disabled': {
        backgroundColor: colors.disabled,
        color: colors.text.disabled,
        cursor: 'not-allowed',
      },
    },
    secondary: {
      backgroundColor: colors.neutral[100],
      color: colors.secondary,
      border: `1px solid ${colors.border}`,
      ':hover': {
        backgroundColor: colors.neutral[200],
      },
      ':active': {
        backgroundColor: colors.neutral[300],
      },
    },
    success: {
      backgroundColor: colors.success,
      color: colors.text.inverse,
      ':hover': {
        backgroundColor: '#15803d',
      },
    },
    danger: {
      backgroundColor: colors.error,
      color: colors.text.inverse,
      ':hover': {
        backgroundColor: '#b91c1c',
      },
    },
    outline: {
      backgroundColor: 'transparent',
      color: colors.primary,
      border: `2px solid ${colors.primary}`,
      ':hover': {
        backgroundColor: colors.primary,
        color: colors.text.inverse,
      },
    },
    ghost: {
      backgroundColor: 'transparent',
      color: colors.primary,
      ':hover': {
        backgroundColor: colors.primary,
        color: colors.text.inverse,
      },
    },
  },

  // Card Styles
  card: {
    base: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.lg,
      border: `1px solid ${colors.border}`,
      padding: spacing[6],
      boxShadow: shadows.sm,
      transition: transitions.base,
    },
    elevated: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.lg,
      boxShadow: shadows.lg,
      padding: spacing[6],
    },
    flat: {
      backgroundColor: colors.neutral[50],
      borderRadius: borderRadius.lg,
      border: 'none',
      padding: spacing[6],
    },
    interactive: {
      cursor: 'pointer',
      ':hover': {
        boxShadow: shadows.md,
      },
    },
  },

  // Input Styles
  input: {
    base: {
      padding: `${spacing[2]} ${spacing[3]}`,
      borderRadius: borderRadius.md,
      fontSize: typography.fontSize.sm,
      border: `1px solid ${colors.border}`,
      backgroundColor: colors.surface,
      color: colors.text.primary,
      transition: transitions.base,
      fontFamily: typography.fontFamily.base,
      ':focus': {
        outline: 'none',
        borderColor: colors.primary,
        boxShadow: `0 0 0 3px rgba(227, 32, 40, 0.1)`,
      },
      ':disabled': {
        backgroundColor: colors.disabled,
        color: colors.text.disabled,
        cursor: 'not-allowed',
      },
    },
    error: {
      borderColor: colors.error,
      ':focus': {
        boxShadow: `0 0 0 3px rgba(220, 38, 38, 0.1)`,
      },
    },
  },

  // Badge Styles
  badge: {
    base: {
      display: 'inline-block',
      padding: `${spacing[1]} ${spacing[3]}`,
      borderRadius: borderRadius.full,
      fontSize: typography.fontSize.xs,
      fontWeight: typography.fontWeight.semibold,
    },
    primary: {
      backgroundColor: colors.primary,
      color: colors.text.inverse,
    },
    success: {
      backgroundColor: colors.success,
      color: colors.text.inverse,
    },
    warning: {
      backgroundColor: colors.warning,
      color: colors.secondary,
    },
    error: {
      backgroundColor: colors.error,
      color: colors.text.inverse,
    },
    info: {
      backgroundColor: colors.info,
      color: colors.text.inverse,
    },
    neutral: {
      backgroundColor: colors.neutral[200],
      color: colors.text.primary,
    },
  },

  // Modal Styles
  modal: {
    overlay: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.5)',
      zIndex: 1000,
    },
    content: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.xl,
      boxShadow: shadows['3xl'],
      padding: spacing[6],
      maxWidth: '500px',
      zIndex: 1001,
    },
    header: {
      marginBottom: spacing[4],
    },
    title: {
      fontSize: typography.fontSize['2xl'],
      fontWeight: typography.fontWeight.bold,
      color: colors.text.primary,
      margin: 0,
    },
    body: {
      marginBottom: spacing[6],
    },
    footer: {
      display: 'flex',
      gap: spacing[3],
      justifyContent: 'flex-end',
    },
  },

  // Table Styles
  table: {
    base: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: typography.fontSize.sm,
    },
    header: {
      backgroundColor: colors.neutral[50],
      borderBottom: `2px solid ${colors.border}`,
    },
    headerCell: {
      padding: `${spacing[3]} ${spacing[4]}`,
      textAlign: 'left',
      fontWeight: typography.fontWeight.semibold,
      color: colors.text.secondary,
    },
    row: {
      borderBottom: `1px solid ${colors.border}`,
      ':hover': {
        backgroundColor: colors.hover,
      },
    },
    cell: {
      padding: `${spacing[3]} ${spacing[4]}`,
      color: colors.text.primary,
    },
  },
};

/**
 * Helper functions for styling
 */
export const getStatusColor = (status) => {
  const statusMap = {
    pending: colors.status.pending,
    in_progress: colors.status.in_progress,
    in_process: colors.status.in_progress,
    completed: colors.status.completed,
    failed: colors.status.failed,
    assigned: colors.status.assigned,
    follow_up: colors.status.follow_up,
    converted: colors.status.converted,
    lost: colors.status.lost,
    approved: colors.success,
    rejected: colors.error,
    meeting_scheduled: colors.info,
    followup_pending: colors.warning,
    proposal_sent: colors.info,
    negotiation: colors.accent.orange,
  };
  return statusMap[status] || colors.neutral[400];
};

export const getStatusBgColor = (status) => {
  const statusColor = getStatusColor(status);
  const colorMap = {
    [colors.success]: 'rgba(22, 163, 74, 0.1)',
    [colors.warning]: 'rgba(234, 179, 8, 0.1)',
    [colors.error]: 'rgba(220, 38, 38, 0.1)',
    [colors.info]: 'rgba(37, 99, 235, 0.1)',
    [colors.primary]: 'rgba(227, 32, 40, 0.1)',
  };
  return colorMap[statusColor] || 'rgba(107, 114, 128, 0.1)';
};

export default {
  colors,
  typography,
  spacing,
  shadows,
  borderRadius,
  borders,
  transitions,
  componentStyles,
  getStatusColor,
  getStatusBgColor,
};
