import React from 'react';
import { componentStyles, spacing } from '../../styles/designSystem';

/**
 * Unified Input Component
 * Supports various input types with consistent styling
 */
const Input = ({
  type = 'text',
  placeholder = '',
  value = '',
  onChange,
  error = false,
  disabled = false,
  label,
  helperText,
  className = '',
  style = {},
  ...props
}) => {
  const baseStyle = componentStyles.input.base;
  const errorStyle = error ? componentStyles.input.error : {};

  const inputStyle = {
    ...baseStyle,
    ...errorStyle,
    ...style,
  };

  return (
    <div className={`gb-input-wrapper ${className}`} style={{ marginBottom: spacing[4] }}>
      {label && (
        <label
          style={{
            display: 'block',
            marginBottom: spacing[2],
            fontWeight: 600,
            fontSize: '14px',
          }}
        >
          {label}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        style={inputStyle}
        className={`gb-input gb-input-${type} ${error ? 'gb-input-error' : ''}`}
        {...props}
      />
      {error && helperText && (
        <span
          style={{
            display: 'block',
            marginTop: spacing[1],
            color: '#dc2626',
            fontSize: '12px',
          }}
        >
          {helperText}
        </span>
      )}
    </div>
  );
};

export default Input;
