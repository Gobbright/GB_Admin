import React from 'react';
import { componentStyles, spacing } from '../../styles/designSystem';

/**
 * Unified Button Component
 * Supports multiple variants: primary, secondary, success, danger, outline, ghost
 */
const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  onClick,
  className = '',
  style = {},
  type = 'button',
  ...props
}) => {
  const baseStyle = componentStyles.button.base;
  const variantStyle = componentStyles.button[variant] || componentStyles.button.primary;

  const sizeStyles = {
    sm: {
      padding: `${spacing[1]} ${spacing[3]}`,
      fontSize: '12px',
    },
    md: {
      padding: `${spacing[2]} ${spacing[4]}`,
      fontSize: '14px',
    },
    lg: {
      padding: `${spacing[3]} ${spacing[5]}`,
      fontSize: '16px',
    },
  };

  const combinedStyle = {
    ...baseStyle,
    ...sizeStyles[size],
    ...variantStyle,
    ...style,
    opacity: disabled || loading ? 0.6 : 1,
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      style={combinedStyle}
      className={`gb-button gb-button-${variant} gb-button-${size} ${className}`}
      {...props}
    >
      {loading && <span className="spinner" style={{ marginRight: spacing[2] }}>⌛</span>}
      {icon && <span>{icon}</span>}
      {children}
    </button>
  );
};

export default Button;
