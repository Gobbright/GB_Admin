import React from 'react';
import { componentStyles } from '../../styles/designSystem';

/**
 * Unified Card Component
 * Supports variants: base, elevated, flat
 */
const Card = ({
  children,
  variant = 'base',
  interactive = false,
  className = '',
  style = {},
  onClick,
  ...props
}) => {
  const baseStyle = componentStyles.card.base;
  const variantStyle = componentStyles.card[variant] || componentStyles.card.base;
  const interactiveStyle = interactive ? componentStyles.card.interactive : {};

  const combinedStyle = {
    ...baseStyle,
    ...variantStyle,
    ...interactiveStyle,
    ...style,
  };

  return (
    <div
      className={`gb-card gb-card-${variant} ${interactive ? 'gb-card-interactive' : ''} ${className}`}
      style={combinedStyle}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
