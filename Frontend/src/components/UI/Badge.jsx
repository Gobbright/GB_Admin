import React from 'react';
import { componentStyles, getStatusColor } from '../../styles/designSystem';

/**
 * Unified Badge Component
 * Displays status/tags with various variants
 */
const Badge = ({
  children,
  variant = 'neutral',
  status = null,
  className = '',
  style = {},
  ...props
}) => {
  const baseStyle = componentStyles.badge.base;
  let badgeVariantStyle;

  // If status is provided, use status mapping
  if (status) {
    const statusColor = getStatusColor(status);
    badgeVariantStyle = {
      backgroundColor: statusColor,
      color: '#ffffff',
    };
  } else {
    badgeVariantStyle = componentStyles.badge[variant] || componentStyles.badge.neutral;
  }

  const combinedStyle = {
    ...baseStyle,
    ...badgeVariantStyle,
    ...style,
  };

  return (
    <span
      className={`gb-badge gb-badge-${variant} ${className}`}
      style={combinedStyle}
      {...props}
    >
      {children}
    </span>
  );
};

export default Badge;
