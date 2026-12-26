import { useEffect, useRef } from "react";
import "./MenuDialog.css";

// Okno na środku menu; kliknięcie obok albo Escape zamyka
export default function MenuDialog({ title, onClose, children }) {
  const dialogRef = useRef(null);
  useEffect(() => dialogRef.current.showModal(), []);
  return (
    <dialog
      className="menu-dialog"
      ref={dialogRef}
      aria-labelledby="menu-dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="menu-dialog__body">
        <h2 className="main-menu__heading" id="menu-dialog-title">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
