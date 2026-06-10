import { useState } from "react";
import { useNotification } from "../../../hooks/useNotification";

export default function SaveButton({
  onClick,
  label = "Save",
  disabled = false,
  variant = "primary",
  size = "md",
  showNotification = true,
  successMessage = "✓ Saved successfully!",
  errorMessage = "✕ Failed to save",
}) {
  const [loading, setLoading] = useState(false);
  const notification = useNotification();

  const sizeClasses = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  const variantClasses = {
    primary: "bg-[#e50914] hover:bg-[#c80811] text-white",
    success: "bg-green-600 hover:bg-green-700 text-white",
    secondary: "bg-gray-600 hover:bg-gray-700 text-white",
  };

  async function handleClick() {
    try {
      setLoading(true);
      await onClick?.();
      if (showNotification) {
        notification.success(successMessage);
      }
    } catch (error) {
      if (showNotification) {
        notification.error(errorMessage);
      }
      console.error("Save error:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={disabled || loading}
      className={`flex items-center justify-center gap-2 rounded-lg font-semibold transition-all ${
        sizeClasses[size]
      } ${variantClasses[variant]} disabled:opacity-50 disabled:cursor-not-allowed ${
        loading ? "opacity-75" : ""
      }`}
    >
      {loading ? (
        <>
          <span className="animate-spin">⟳</span>
          Saving...
        </>
      ) : (
        <>
          💾
          {label}
        </>
      )}
    </button>
  );
}
