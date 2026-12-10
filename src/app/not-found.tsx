import Link from 'next/link';
import { HeartSunLeafEmblem } from '@/components/brand/LetzBeWellLogo';

export default function NotFoundPage() {
  return (
    <section className="bg-surface rounded-[22px] p-8 sm:p-14 border border-neutralTone/20 text-center max-w-2xl mx-auto space-y-5">
      <div className="w-24 h-24 mx-auto rounded-full bg-surfaceLight border border-neutralTone/20 p-2 shadow-xs overflow-hidden">
        <HeartSunLeafEmblem />
      </div>
      <span className="inline-block px-3 py-1 rounded-full bg-primary-light text-primary-dark text-xs font-bold">
        404 — Page Not Found
      </span>
      <h1 className="font-headline text-3xl sm:text-4xl font-bold text-ink">
        We couldn’t find that page.
      </h1>
      <p className="text-sm sm:text-base text-muted leading-relaxed">
        The link may have moved or the page was recently updated by our team. Explore our main
        sections below.
      </p>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="btn-primary min-h-[48px] px-6 py-3 text-sm font-semibold inline-flex items-center justify-center"
        >
          Return Home
        </Link>
        <Link
          href="/programs"
          className="btn-secondary min-h-[48px] px-6 py-3 text-sm font-semibold inline-flex items-center justify-center"
        >
          Explore Programs
        </Link>
        <Link
          href="/events"
          className="btn-outlined min-h-[48px] px-6 py-3 text-sm font-semibold inline-flex items-center justify-center"
        >
          Upcoming Events
        </Link>
      </div>
    </section>
  );
}
