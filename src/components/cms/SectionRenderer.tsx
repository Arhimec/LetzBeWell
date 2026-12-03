import React from 'react';
import Link from 'next/link';
import { BrandHeroLockup } from '@/components/brand/LetzBeWellLogo';
import type {
  CtaBannerBlockContent,
  FeatureCardsBlockContent,
  HeroBlockContent,
  ImageGalleryBlockContent,
  PageSection,
  RichTextBlockContent,
  TeamGridBlockContent,
} from '@/modules/page-cms';
import { buildSectionTypographyCssVars } from '@/modules/page-cms/domain/typography';
import { getToneStyles, isInternalHref } from './tone-styles';

function SmartLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (isInternalHref(href)) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

function HeroBlockView({ content }: { content: HeroBlockContent }) {
  const hasRightVisual = Boolean(content.imageUrl || content.showBrandEmblem);
  const hasRightColumn = hasRightVisual || content.stats.length > 0;

  return (
    <div className="bg-surface rounded-[22px] p-5 sm:p-10 lg:p-14 border border-neutralTone/20 relative overflow-hidden">
      <div
        className="hidden md:block absolute -top-16 -right-16 w-64 h-64 rounded-full bg-primary/20 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="hidden md:block absolute -bottom-20 right-36 w-52 h-52 rounded-full bg-secondary/15 pointer-events-none"
        aria-hidden="true"
      />

      <div
        className={`grid grid-cols-1 ${
          hasRightColumn ? 'lg:grid-cols-12' : ''
        } gap-6 sm:gap-8 lg:gap-10 items-center relative z-10`}
      >
        <div
          className={`${
            hasRightColumn ? 'lg:col-span-7' : 'max-w-3xl'
          } space-y-5 sm:space-y-6 min-w-0`}
        >
          {content.badge ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-light border border-primary/40 text-primary-dark text-[11px] sm:text-xs font-semibold tracking-wide max-w-full">
              <span className="w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
              <span className="truncate">{content.badge}</span>
            </div>
          ) : null}

          <h1 className="font-headline text-3xl sm:text-5xl lg:text-[52px] font-bold text-ink leading-[1.1] tracking-tight break-words">
            {content.headline}
          </h1>

          <p className="text-sm sm:text-lg text-muted max-w-2xl leading-relaxed">
            {content.subheadline}
          </p>

          <div className="tri-divider space-y-1.5 max-w-[200px] py-1" aria-hidden="true">
            <span className="bg-primary-dark w-36" />
            <span className="bg-secondary-dark w-44" />
            <span className="bg-tertiary-dark w-28" />
          </div>

          {content.ctaButtons.length > 0 ? (
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
              {content.ctaButtons.map((btn, idx) => {
                const variantClass =
                  btn.variant === 'primary'
                    ? 'btn-primary'
                    : btn.variant === 'secondary'
                      ? 'btn-secondary'
                      : 'btn-outlined';
                return (
                  <SmartLink
                    key={`${btn.label}-${idx}`}
                    href={btn.href}
                    className={`${variantClass} min-h-[48px] px-6 py-3 text-sm font-semibold inline-flex items-center justify-center text-center`}
                  >
                    {btn.label}
                  </SmartLink>
                );
              })}
            </div>
          ) : null}
        </div>

        {hasRightColumn ? (
          <div className="lg:col-span-5 min-w-0">
            <div className="bg-surfaceLight rounded-[22px] p-5 sm:p-7 border border-neutralTone/20 shadow-sm space-y-5">
              {content.imageUrl ? (
                <div className="rounded-2xl overflow-hidden bg-canvas border border-neutralTone/15 flex flex-col items-center text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={content.imageUrl}
                    alt={content.imageAlt || content.headline}
                    className="w-full aspect-[4/3] object-cover bg-surface"
                  />
                  {content.locationBadge ? (
                    <div className="px-4 py-3">
                      <span className="inline-block bg-surface text-ink text-[11px] sm:text-xs font-semibold px-3.5 py-1.5 rounded-full border border-neutralTone/25">
                        {content.locationBadge}
                      </span>
                    </div>
                  ) : null}
                </div>
              ) : content.showBrandEmblem ? (
                <div className="rounded-2xl overflow-hidden bg-canvas border border-neutralTone/15 py-6 px-4 sm:py-8 sm:px-6 flex flex-col items-center justify-center text-center">
                  <BrandHeroLockup />
                  {content.locationBadge ? (
                    <span className="mt-3 bg-surface text-ink text-[11px] sm:text-xs font-semibold px-3.5 py-1.5 rounded-full border border-neutralTone/25">
                      {content.locationBadge}
                    </span>
                  ) : null}
                </div>
              ) : null}

              {content.stats.length > 0 ? (
                <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
                  {content.stats.map((stat, idx) => {
                    const tone = getToneStyles(stat.accent);
                    return (
                      <div key={`${stat.label}-${idx}`} className="bg-canvas rounded-2xl p-2.5 sm:p-3 min-w-0">
                        <div className={`font-headline font-bold text-xl sm:text-2xl ${tone.accentText}`}>
                          {stat.value}
                        </div>
                        <div className="text-[11px] sm:text-xs text-muted mt-0.5 truncate">
                          {stat.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function RichTextBlockView({ content }: { content: RichTextBlockContent }) {
  const tone = getToneStyles(content.tone);
  return (
    <div className={`${tone.cardBg} rounded-[22px] p-6 sm:p-9 lg:p-11 border ${tone.border}`}>
      <div
        className={
          content.imageUrl
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start'
            : 'space-y-4'
        }
      >
        <div className={content.imageUrl ? 'lg:col-span-7 space-y-4 min-w-0' : 'space-y-4'}>
          {content.eyebrow ? (
            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${tone.badgeBg} ${tone.badgeText}`}
            >
              {content.eyebrow}
            </span>
          ) : null}
          <h2 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-ink leading-tight">
            {content.heading}
          </h2>
          <div
            className="cms-prose text-sm sm:text-base text-muted max-w-4xl"
            dangerouslySetInnerHTML={{ __html: content.bodyHtml }}
          />
        </div>

        {content.imageUrl ? (
          <figure className="lg:col-span-5 bg-surfaceLight rounded-2xl overflow-hidden border border-neutralTone/20 shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={content.imageUrl}
              alt={content.imageAlt || content.heading}
              loading="lazy"
              className="w-full aspect-[4/3] object-cover bg-surface"
            />
            {content.imageCaption ? (
              <figcaption className="px-4 py-2.5 text-xs sm:text-sm text-muted">
                {content.imageCaption}
              </figcaption>
            ) : null}
          </figure>
        ) : null}
      </div>
    </div>
  );
}

function FeatureCardsBlockView({ content }: { content: FeatureCardsBlockContent }) {
  const gridColsClass =
    content.columns === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : content.columns === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 md:grid-cols-3';

  return (
    <div className="space-y-6">
      <div className="space-y-2 max-w-3xl">
        {content.eyebrow ? (
          <p className="text-xs font-bold uppercase tracking-wider text-secondary-dark">
            {content.eyebrow}
          </p>
        ) : null}
        <h2 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-ink leading-tight">
          {content.heading}
        </h2>
        {content.subtitle ? (
          <p className="text-sm sm:text-base text-muted leading-relaxed">{content.subtitle}</p>
        ) : null}
      </div>

      <div className={`grid ${gridColsClass} gap-4 sm:gap-6`}>
        {content.cards.map((card, idx) => {
          const tone = getToneStyles(card.accent);
          return (
            <article
              key={`${card.title}-${idx}`}
              className={`bg-surfaceLight rounded-[22px] overflow-hidden border ${tone.border} flex flex-col justify-between shadow-xs`}
            >
              {card.imageUrl ? (
                <div className="w-full aspect-[16/10] bg-surface overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.imageUrl}
                    alt={card.imageAlt || card.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}
              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  {card.badge ? (
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${tone.badgeBg} ${tone.badgeText}`}
                    >
                      {card.badge}
                    </span>
                  ) : null}
                  <h3 className="font-headline text-lg sm:text-xl font-bold text-ink">
                    {card.title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">{card.description}</p>
                </div>
                {card.linkLabel && card.linkHref ? (
                  <div className="pt-1">
                    <SmartLink
                      href={card.linkHref}
                      className={`inline-flex items-center text-sm font-semibold ${tone.accentText} hover:underline`}
                    >
                      {card.linkLabel}
                    </SmartLink>
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function ImageGalleryBlockView({ content }: { content: ImageGalleryBlockContent }) {
  return (
    <div className="space-y-5">
      {content.heading || content.caption ? (
        <div className="space-y-1.5 max-w-3xl">
          {content.heading ? (
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-ink">
              {content.heading}
            </h2>
          ) : null}
          {content.caption ? <p className="text-sm text-muted">{content.caption}</p> : null}
        </div>
      ) : null}

      <div
        className={`grid grid-cols-1 ${
          content.images.length === 1
            ? 'max-w-3xl'
            : content.images.length === 2
              ? 'sm:grid-cols-2'
              : 'sm:grid-cols-2 lg:grid-cols-3'
        } gap-4 sm:gap-5`}
      >
        {content.images.map((image, idx) => (
          <figure
            key={`${image.url}-${idx}`}
            className="bg-surfaceLight rounded-[22px] overflow-hidden border border-neutralTone/20 shadow-xs"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.url}
              alt={image.alt}
              loading="lazy"
              className="w-full aspect-[4/3] object-cover bg-surface"
            />
            {image.caption ? (
              <figcaption className="px-4 py-3 text-xs sm:text-sm text-muted">
                {image.caption}
              </figcaption>
            ) : null}
          </figure>
        ))}
      </div>
    </div>
  );
}

function CtaBannerBlockView({ content }: { content: CtaBannerBlockContent }) {
  const tone = getToneStyles(content.tone);
  return (
    <div
      className={`${tone.cardBg} rounded-[22px] p-6 sm:p-10 border ${tone.border} flex flex-col lg:flex-row lg:items-center justify-between gap-6`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
        {content.imageUrl ? (
          <div className="w-full sm:w-36 sm:h-28 rounded-2xl overflow-hidden border border-neutralTone/20 bg-surfaceLight shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={content.imageUrl}
              alt={content.imageAlt || content.heading}
              loading="lazy"
              className="w-full h-44 sm:h-full object-cover"
            />
          </div>
        ) : null}
        <div className="space-y-2.5 max-w-2xl min-w-0">
          {content.badge ? (
            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${tone.badgeBg} ${tone.badgeText}`}
            >
              {content.badge}
            </span>
          ) : null}
          <h2 className="font-headline text-2xl sm:text-3xl font-bold text-ink leading-tight">
            {content.heading}
          </h2>
          <p className="text-sm sm:text-base text-muted leading-relaxed">{content.body}</p>
        </div>
      </div>
      <div className="shrink-0">
        <SmartLink
          href={content.primaryCta.href}
          className="btn-primary min-h-[48px] px-7 py-3 text-sm font-semibold inline-flex items-center justify-center w-full sm:w-auto"
        >
          {content.primaryCta.label}
        </SmartLink>
      </div>
    </div>
  );
}

function TeamGridBlockView({ content }: { content: TeamGridBlockContent }) {
  const featuredMembers = content.members.filter((m) => m.featured);
  const regularMembers = content.members.filter((m) => !m.featured);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2 max-w-3xl">
        {content.eyebrow ? (
          <p className="text-xs font-bold uppercase tracking-wider text-secondary-dark">
            {content.eyebrow}
          </p>
        ) : null}
        <h2 className="font-headline text-2xl sm:text-4xl font-bold text-ink leading-tight">
          {content.heading}
        </h2>
        {content.intro ? (
          <p className="text-sm sm:text-base text-muted leading-relaxed">{content.intro}</p>
        ) : null}
      </div>

      {featuredMembers.map((member, idx) => {
        const tone = getToneStyles(member.accent);
        return (
          <article
            key={`${member.name}-feat-${idx}`}
            className="bg-surfaceLight rounded-[22px] p-6 sm:p-9 border border-primary/35 shadow-xs flex flex-col md:flex-row gap-6 items-start"
          >
            {member.photoUrl ? (
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl border border-neutralTone/20 overflow-hidden bg-surface shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={member.photoUrl}
                  alt={member.name}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div
                className={`w-20 h-20 sm:w-24 sm:h-24 rounded-3xl border flex items-center justify-center font-headline text-2xl sm:text-3xl font-bold shrink-0 ${tone.avatarBg} ${tone.avatarText}`}
                aria-hidden="true"
              >
                {member.initials}
              </div>
            )}
            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-headline text-xl sm:text-2xl font-bold text-ink">
                  {member.name}
                </h3>
                {member.languages ? (
                  <span className="px-2.5 py-1 rounded-full bg-surface text-xs font-semibold text-muted">
                    {member.languages}
                  </span>
                ) : null}
              </div>
              <p className={`text-sm font-semibold ${tone.accentText}`}>{member.role}</p>
              <p className="text-sm sm:text-base text-muted leading-relaxed">{member.bio}</p>
              {member.tags && member.tags.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {member.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full bg-primary-light text-primary-dark text-xs font-semibold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </article>
        );
      })}

      {regularMembers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {regularMembers.map((member, idx) => {
            const tone = getToneStyles(member.accent);
            return (
              <article
                key={`${member.name}-${idx}`}
                className="bg-surfaceLight rounded-[22px] p-6 border border-neutralTone/20 shadow-xs space-y-3"
              >
                <div className="flex items-center gap-3.5">
                  {member.photoUrl ? (
                    <div className="w-12 h-12 rounded-2xl border border-neutralTone/20 overflow-hidden bg-surface shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center font-headline text-base font-bold shrink-0 ${tone.avatarBg} ${tone.avatarText}`}
                      aria-hidden="true"
                    >
                      {member.initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-headline text-lg font-bold text-ink truncate">
                      {member.name}
                    </h3>
                    <p className={`text-xs font-semibold ${tone.accentText}`}>{member.role}</p>
                  </div>
                </div>
                <p className="text-sm text-muted leading-relaxed">{member.bio}</p>
                {member.languages ? (
                  <p className="text-xs font-semibold text-muted">{member.languages}</p>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function SectionRenderer({ section }: { section: PageSection }) {
  let rendered: React.ReactNode = null;
  switch (section.blockType) {
    case 'hero':
      rendered = <HeroBlockView content={section.content as HeroBlockContent} />;
      break;
    case 'rich_text':
      rendered = <RichTextBlockView content={section.content as RichTextBlockContent} />;
      break;
    case 'feature_cards':
      rendered = <FeatureCardsBlockView content={section.content as FeatureCardsBlockContent} />;
      break;
    case 'image_gallery':
      rendered = <ImageGalleryBlockView content={section.content as ImageGalleryBlockContent} />;
      break;
    case 'cta_banner':
      rendered = <CtaBannerBlockView content={section.content as CtaBannerBlockContent} />;
      break;
    case 'team_grid':
      rendered = <TeamGridBlockView content={section.content as TeamGridBlockContent} />;
      break;
    default:
      return null;
  }

  const typography = section.content.typography;
  const cssVars = buildSectionTypographyCssVars(typography);
  if (!cssVars || !typography) {
    return rendered;
  }

  return (
    <div
      className="lbw-section-styled"
      data-has-heading-font={typography.headingFont ? 'true' : undefined}
      data-has-body-font={typography.bodyFont ? 'true' : undefined}
      data-has-heading-scale={typography.headingSize ? 'true' : undefined}
      data-has-body-scale={typography.bodySize ? 'true' : undefined}
      data-has-heading-color={typography.headingColor ? 'true' : undefined}
      data-has-text-color={typography.textColor ? 'true' : undefined}
      style={cssVars as React.CSSProperties}
    >
      {rendered}
    </div>
  );
}
