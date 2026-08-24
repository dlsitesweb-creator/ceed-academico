import { useEffect, useState, type ImgHTMLAttributes } from "react";

type InstitutionalImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> & {
  src: string;
  alt: string;
};

const versionedSource = (src: string) => `${src}${src.includes("?") ? "&" : "?"}v=ceed-20260821`;

/** Imagem institucional com uma tentativa automática de recuperação do cache. */
export default function InstitutionalImage({ src, alt, className, onError, ...props }: InstitutionalImageProps) {
  const [currentSrc, setCurrentSrc] = useState(() => versionedSource(src));
  const [retrying, setRetrying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => { setCurrentSrc(versionedSource(src)); setRetrying(false); setFailed(false); }, [src]);

  if (failed) return <div role="img" aria-label={alt} className={`grid place-items-center bg-[#dbe9fb] p-5 text-center text-xs font-semibold text-[#234b82] ${className || ""}`}>Imagem institucional indisponível no momento.</div>;

  return <img {...props} src={currentSrc} alt={alt} className={className} decoding="async" loading="eager" onError={event => {
    onError?.(event);
    if (!retrying) { setRetrying(true); setCurrentSrc(`${src}${src.includes("?") ? "&" : "?"}v=${Date.now()}`); return; }
    setFailed(true);
  }} />;
}
