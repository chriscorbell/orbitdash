import { type ReactNode, useState } from "react";
import { Dialog as MotifDialog, DialogContent, DialogTitle } from "@chriscorbell/motif";

interface DialogProps {
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: (close: () => void) => ReactNode;
}

export function Dialog({ title, onClose, wide = false, children }: DialogProps) {
  const [open, setOpen] = useState(true);
  function close() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) onClose();
    else setOpen(false);
  }

  return (
    <MotifDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent
        className="dialog"
        data-wide={wide || undefined}
        onCloseAutoFocus={() => {
          if (!open) onClose();
        }}
      >
        <div className="dialog-body">
          <DialogTitle className="dialog-title">{title}</DialogTitle>
          {children(close)}
        </div>
      </DialogContent>
    </MotifDialog>
  );
}
