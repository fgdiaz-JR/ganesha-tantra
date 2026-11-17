"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export function BrandLogo({ full = false }: { full?: boolean }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const syncTheme = () => setDark(root.dataset.theme === "dark");
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  return (
    <Image
      src={full ? (dark ? "/brand/logo-dark.png" : "/brand/logo-light.png") : (dark ? "/brand/mark-dark.png" : "/brand/mark-light.png")}
      alt="Ganesha Tantra"
      width={full ? 260 : 72}
      height={full ? 145 : 72}
      priority
      className={full ? "auth-logo" : "brand-mark"}
    />
  );
}
