import { showSuccessToast, showErrorToast, showWarningToast, showInfoToast } from "../components/Shared/UI/Toast";

export function useNotification() {
  return {
    success: (message, duration) => {
      showSuccessToast(message, duration);
      if (window.playNotificationSound) {
        window.playNotificationSound("success");
      }
    },
    error: (message, duration) => {
      showErrorToast(message, duration);
      if (window.playNotificationSound) {
        window.playNotificationSound("error");
      }
    },
    warning: (message, duration) => {
      showWarningToast(message, duration);
      if (window.playNotificationSound) {
        window.playNotificationSound("warning");
      }
    },
    info: (message, duration) => {
      showInfoToast(message, duration);
    },
  };
}
