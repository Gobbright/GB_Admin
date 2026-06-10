import { useState, useEffect } from "react";

const toastQueue = [];
let toastId = 0;

export function useToast() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handleToast = (toast) => {
      const id = toastId++;
      const newToast = { ...toast, id };
      setToasts((prev) => [...prev, newToast]);

      if (toast.duration !== 0) {
        const timeout = setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, toast.duration || 3000);
      }
      return id;
    };

    window.showToast = handleToast;
    return () => delete window.showToast;
  }, []);

  return { toasts, setToasts };
}

export function showToast(message, type = "success", duration = 3000) {
  if (window.showToast) {
    window.showToast({ message, type, duration });
  }
}

export function showSuccessToast(message, duration = 3000) {
  showToast(message, "success", duration);
}

export function showErrorToast(message, duration = 3000) {
  showToast(message, "error", duration);
}

export function showWarningToast(message, duration = 3000) {
  showToast(message, "warning", duration);
}

export function showInfoToast(message, duration = 3000) {
  showToast(message, "info", duration);
}

function playNotificationSound(type = "success") {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();

    if (type === "success") {
      const notes = [523.25, 659.25, 783.99]; // C, E, G
      let startTime = audioContext.currentTime;

      notes.forEach((freq, index) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.connect(gain);
        gain.connect(audioContext.destination);

        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.3, startTime + index * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + index * 0.1 + 0.15);

        osc.start(startTime + index * 0.1);
        osc.stop(startTime + index * 0.1 + 0.15);
      });
    } else if (type === "error") {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();

      osc.connect(gain);
      gain.connect(audioContext.destination);

      osc.frequency.value = 200;
      gain.gain.setValueAtTime(0.3, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

      osc.start(audioContext.currentTime);
      osc.stop(audioContext.currentTime + 0.3);
    } else if (type === "warning") {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();

      osc.connect(gain);
      gain.connect(audioContext.destination);

      osc.frequency.setValueAtTime(400, audioContext.currentTime);
      osc.frequency.setValueAtTime(500, audioContext.currentTime + 0.1);
      gain.gain.setValueAtTime(0.3, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

      osc.start(audioContext.currentTime);
      osc.stop(audioContext.currentTime + 0.2);
    }
  } catch (e) {
    console.log("Audio playback not available");
  }
}

export default function ToastContainer() {
  const { toasts, setToasts } = useToast();

  useEffect(() => {
    window.playNotificationSound = playNotificationSound;
  }, []);

  const getIcon = (type) => {
    switch (type) {
      case "success":
        return "✓";
      case "error":
        return "✕";
      case "warning":
        return "⚠";
      case "info":
        return "ℹ";
      default:
        return "•";
    }
  };

  const getColors = (type) => {
    switch (type) {
      case "success":
        return "bg-emerald-50 text-emerald-900 border-emerald-200";
      case "error":
        return "bg-red-50 text-red-900 border-red-200";
      case "warning":
        return "bg-amber-50 text-amber-900 border-amber-200";
      case "info":
        return "bg-blue-50 text-blue-900 border-blue-200";
      default:
        return "bg-gray-50 text-gray-900 border-gray-200";
    }
  };

  return (
    <div className="fixed bottom-6 right-6 flex flex-col gap-2 pointer-events-none z-[9999]">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg animate-in fade-in slide-in-from-right-4 duration-300 ${getColors(
            toast.type
          )}`}
          role="alert"
        >
          <span className="flex-shrink-0 text-lg font-bold">{getIcon(toast.type)}</span>
          <span className="text-sm font-medium">{toast.message}</span>
          <button
            onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
            className="flex-shrink-0 ml-2 opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
