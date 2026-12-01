import React from 'react';
import Link from 'next/link';
import { formatEventDateParts } from '@/lib/formatters';
import type { EventDTO } from '@/modules/events-programs';
import type { ProjectSummaryDTO } from '@/modules/resources-showcase';
import { ThemeArtwork } from '@/components/projects/ThemeArtwork';

export interface HomeSpotlightsProps {
  featuredProjects: ProjectSummaryDTO[];
  nextEvent: EventDTO | null;
}

export function HomeSpotlights({ featuredProjects, nextEvent }: HomeSpotlightsProps) {
  return (
    <div className="space-y-10 sm:space-y-14 mt-10 sm:mt-14">
      {/* Featured Active Initiatives */}
      {featuredProjects.length > 0 ? (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary-dark">
                Live Impact Across Luxembourg
              </p>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-ink">
                Featured Active Initiatives
              </h2>
            </div>
            <Link
              href="/projects"
              className="text-sm font-semibold text-primary-dark hover:underline shrink-0"
            >
              View All Projects →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {featuredProjects.map((project) => (
              <article
                key={project.id}
                className="bg-surfaceLight rounded-[22px] overflow-hidden border border-neutralTone/20 shadow-xs flex flex-col justify-between"
              >
                <div className="aspect-[16/9] bg-surface overflow-hidden">
                  {project.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.coverUrl}
                      alt={project.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ThemeArtwork theme={project.presetTheme} className="w-full h-full object-cover" />
                  )}
                </div>

                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-secondary-light text-secondary-dark text-xs font-bold">
                        Active Initiative
                      </span>
                      <span className="text-xs font-semibold text-muted">{project.beneficiary}</span>
                    </div>
                    <h3 className="font-headline text-xl font-bold text-ink">{project.title}</h3>
                    <p className="text-xs font-semibold text-muted">📍 {project.location}</p>
                    <p className="text-sm text-muted leading-relaxed">{project.summary}</p>
                  </div>

                  <div className="pt-2">
                    <Link
                      href="/projects"
                      className="text-sm font-semibold text-secondary-dark hover:underline"
                    >
                      Explore Project Gallery →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* Next Community Event Spotlight */}
      {nextEvent ? (
        <section className="bg-primary-light/80 rounded-[22px] p-6 sm:p-9 border border-primary/35 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5 min-w-0">
            {(() => {
              const parts = formatEventDateParts(nextEvent.startsAt, nextEvent.endsAt);
              return (
                <div className="w-full sm:w-20 shrink-0 rounded-2xl bg-surfaceLight border border-primary/40 px-4 py-3 flex sm:flex-col items-center justify-between sm:justify-center text-center gap-1">
                  <span className="text-xs font-bold uppercase text-primary-dark">
                    {parts.month}
                  </span>
                  <span className="font-headline text-2xl sm:text-3xl font-bold text-ink leading-none">
                    {parts.day}
                  </span>
                  <span className="text-[11px] font-semibold text-muted">{parts.year}</span>
                </div>
              );
            })()}

            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-0.5 rounded-full bg-primary text-primary-dark text-xs font-bold">
                  Next Community Event
                </span>
                {nextEvent.isFull ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-tertiary-light text-tertiary-dark text-xs font-bold">
                    Full
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-secondary-light text-secondary-dark text-xs font-bold">
                    {nextEvent.seatsRemaining} of {nextEvent.maxCapacity} spots left
                  </span>
                )}
              </div>
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-ink leading-snug">
                {nextEvent.title}
              </h2>
              <p className="text-xs sm:text-sm text-muted">
                🕒 {formatEventDateParts(nextEvent.startsAt, nextEvent.endsAt).timeRange} • 📍{' '}
                {nextEvent.location} • {nextEvent.priceLabel}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <Link
              href="/events"
              className="btn-primary min-h-[48px] px-6 py-3 text-sm font-semibold inline-flex items-center justify-center w-full sm:w-auto"
            >
              Reserve Your Spot →
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
