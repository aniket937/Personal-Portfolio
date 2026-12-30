import { useEffect, useState } from "react";

export function useForensicPhoto(active: boolean) {
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!active || photo) return;
    const image = new Image();
    image.onload = () => setPhoto(image);
    image.src = "/Forensic%20image.jpg";
    return () => {
      image.onload = null;
    };
  }, [active, photo]);
  return photo;
}
