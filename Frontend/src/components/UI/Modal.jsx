import React from 'react';
import { componentStyles, spacing, colors } from '../../styles/designSystem';

/**
 * Unified Modal Component
 * Dialog/Modal with header, body, and footer
 */
const Modal = ({
  isOpen = false,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  className = '',
  ...props
}) => {
  if (!isOpen) return null;

  const sizeStyles = {
    sm: { maxWidth: '400px' },
    md: { maxWidth: '500px' },
    lg: { maxWidth: '700px' },
    xl: { maxWidth: '900px' },
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && onClose) {
      onClose();
    }
  };

  return (
    <div
      style={componentStyles.modal.overlay}
      onClick={handleBackdropClick}
      className={`gb-modal-overlay ${className}`}
    >
      <div
        style={{
          ...componentStyles.modal.content,
          ...sizeStyles[size],
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        }}
        className="gb-modal-content"
        {...props}
      >
        {title && (
          <div style={componentStyles.modal.header}>
            <h2 style={componentStyles.modal.title}>{title}</h2>
            {onClose && (
              <button
                onClick={onClose}
                style={{
                  position: 'absolute',
                  top: spacing[4],
                  right: spacing[4],
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: colors.text.secondary,
                }}
              >
                ×
              </button>
            )}
          </div>
        )}
        <div style={componentStyles.modal.body} className="gb-modal-body">
          {children}
        </div>
        {footer && (
          <div style={componentStyles.modal.footer} className="gb-modal-footer">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
