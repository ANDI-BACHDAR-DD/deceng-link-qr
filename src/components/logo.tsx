/** The corner of a QR code, whose dots run on like a link. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path fill="#6366F1" fillRule="evenodd" d="M8.5 3h9A5.5 5.5 0 0 1 23 8.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 3 17.5v-9A5.5 5.5 0 0 1 8.5 3Zm.3 3.4a2.4 2.4 0 0 0-2.4 2.4v8.4a2.4 2.4 0 0 0 2.4 2.4h8.4a2.4 2.4 0 0 0 2.4-2.4V8.8a2.4 2.4 0 0 0-2.4-2.4Z" />
      <rect x="9.6" y="9.6" width="6.8" height="6.8" rx="1.9" fill="#6366F1" />
      <circle cx="27" cy="17.4" r="2.1" fill="#06B6D4" />
      <circle cx="17.4" cy="27" r="2.1" fill="#06B6D4" />
      <rect x="22" y="22" width="7.2" height="7.2" rx="2.2" fill="#06B6D4" />
    </svg>
  );
}
