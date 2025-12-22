"use client";

import { useEffect, useState } from "react";
import LoginModal from "@/components/LoginModal";

export default function LoginModalController() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setOpen(true);

    window.addEventListener("open-login-modal", handler);
    return () => window.removeEventListener("open-login-modal", handler);
  }, []);

  return <LoginModal open={open} onClose={() => setOpen(false)} />;
}
