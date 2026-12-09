import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useTheme } from "../theme/ThemeContext";
import { playFeedback } from "../lib/feedback";
import "./Toast.css";

const ToastContext = createContext(() => {});

/** const toast = useToast(); toast("Saved"); toast("Failed", "error"); */
// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);

const STICKERS = ["🎀", "🌸", "✨", "💖", "🦋", "🍓"];

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const { sound } = useTheme();

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useMemo(
    () => (message, type = "success") => {
      const id = crypto.randomUUID();
      const sticker = type === "error" ? "⚠️" : STICKERS[Math.floor(Math.random() * STICKERS.length)];
      setToasts((list) => [...list.slice(-3), { id, message, type, sticker }]);
      setTimeout(() => dismiss(id), type === "error" ? 5000 : 2800);
      if (sound) playFeedback(type);
    },
    [dismiss, sound],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <button key={toast.id} type="button" className={`toast toast--${toast.type}`} onClick={() => dismiss(toast.id)}>
            <span>{toast.sticker}</span>
            {toast.message}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
