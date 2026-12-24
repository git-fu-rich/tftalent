// Plain <img> for remote game icons; next/image would need every CDN version configured
export function Icon({ src, alt, size, className = "rounded" }: { src: string; alt: string; size: number; className?: string }) {
  if (!src) return <div style={{ width: size, height: size }} className="rounded bg-neutral-700" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} width={size} height={size} className={className} />;
}
