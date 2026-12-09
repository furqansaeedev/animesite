import Image from "next/image";

export default function SiteMoon({
  className = "",
  imageClassName = "",
  sizes,
  priority = false,
}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`}>
      <div className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(255,244,214,0.4)_0%,rgba(244,220,160,0.2)_38%,rgba(212,175,55,0.08)_60%,transparent_74%)] blur-2xl" />
      <Image
        src="/images/site-moon.webp"
        alt=""
        fill
        priority={priority}
        sizes={sizes}
        className={`object-contain ${imageClassName}`}
      />
    </div>
  );
}
