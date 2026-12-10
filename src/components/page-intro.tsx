export default function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="hero-glow">
      <div className="mx-auto max-w-[900px] px-5 py-16 text-center sm:py-20">
        <p className="animate-rise text-[10px] font-bold uppercase tracking-[0.2em] text-rose-ink">{eyebrow}</p>
        <h1 className="animate-rise display-font mt-3 text-4xl font-bold tracking-[-0.03em] text-ink sm:text-6xl" style={{ animationDelay: "100ms" }}>
          {title}
        </h1>
        {children && (
          <div className="animate-rise mx-auto mt-5 max-w-[560px] text-[15px] leading-7 text-muted" style={{ animationDelay: "200ms" }}>
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
