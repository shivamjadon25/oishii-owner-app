export default function PoweredBy({ className = '' }) {
  return (
    <p className={`text-center text-[11px] font-medium text-muted/80 ${className}`}>
      Powered by{' '}
      <a
        href="https://isomorphic.in"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-ink/85 underline decoration-line underline-offset-2 transition hover:text-vermilion hover:decoration-vermilion"
      >
        Isomorphic
      </a>
    </p>
  );
}
