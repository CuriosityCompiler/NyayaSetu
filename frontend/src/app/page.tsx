'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  MapPin,
  PhoneCall,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { SearchBar } from '@/components/ui/SearchBar';
import { QuickActionCard } from '@/components/dashboard/QuickActionCard';

export default function HomePage() {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, { stiffness: 140, damping: 18, mass: 0.8 });
  const springY = useSpring(pointerY, { stiffness: 140, damping: 18, mass: 0.8 });
  const rotateY = useTransform(springX, [-0.5, 0.5], [-2.5, 2.5]);
  const rotateX = useTransform(springY, [-0.5, 0.5], [2.5, -2.5]);

  const handlePreviewPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - bounds.left) / bounds.width - 0.5);
    pointerY.set((event.clientY - bounds.top) / bounds.height - 0.5);
  };

  const resetPreview = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div className="w-full">
      <section className="border-b border-border/80">
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
            >
              <div className="locale-label mb-8 text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                {t('hero.badge')}
              </div>

              <h1 className="locale-hero max-w-4xl text-[clamp(3.25rem,8vw,7rem)] font-semibold leading-[0.88] tracking-[-0.065em] text-text-primary">
                {t('hero.title')}
              </h1>

              <p className="locale-copy mt-7 max-w-2xl text-base leading-7 text-text-sub sm:text-lg sm:leading-8">
                {t('hero.subtitle')}
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/rights"
                  className="locale-button inline-flex items-center gap-2 rounded-md bg-accent px-5 py-3 text-sm font-semibold text-text-inverse transition-colors hover:bg-accent-muted active:scale-[0.98]"
                >
                  {t('home.exploreRights')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/legal-aid"
                  className="locale-button inline-flex items-center rounded-md border border-border bg-surface px-5 py-3 text-sm font-semibold text-text-primary transition-colors hover:border-accent/50 hover:text-accent active:scale-[0.98]"
                >
                  {t('home.findAid')}
                </Link>
              </div>

              <div className="mt-10 max-w-3xl">
                <SearchBar />
              </div>
            </motion.div>

            <motion.aside
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
              className="relative border-l border-border pl-6 sm:pl-8 lg:mt-24"
            >
              <div className="absolute -left-[5px] top-0 h-2.5 w-2.5 rounded-full bg-accent" />
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-sub">
                {t('home.needHelp')}
              </p>
              <p className="mt-5 text-5xl font-semibold tracking-[-0.04em] text-text-primary">
                15100
              </p>
              <h2 className="locale-card-heading mt-3 max-w-xs text-xl font-semibold tracking-tight text-text-primary">
                {t('home.freeAidCall')}
              </h2>
              <p className="locale-copy mt-3 max-w-sm text-sm leading-6 text-text-sub">
                {t('home.helplineDesc')}
              </p>
              <a
                href="tel:15100"
                className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:text-accent-muted"
              >
                <PhoneCall className="h-4 w-4" />
                {t('home.call')}
                <ArrowRight className="h-4 w-4" />
              </a>
              <div className="mt-8 border-t border-border pt-4 text-xs text-text-sub">
                {t('home.freeTollFree')}
              </div>
            </motion.aside>
          </div>

          <div className="mt-16 grid grid-cols-2 border-y border-border sm:grid-cols-4 lg:mt-20">
            {[
              [t('home.nationalHelpline'), '15100', t('home.legalAdvice')],
              [t('home.authorities'), t('home.states'), t('home.nalsa')],
              [t('home.languageAccess'), t('home.languages'), 'EN, KN, TA, TE, HI, MR'],
              [t('home.citizenCost'), t('home.free'), t('home.act')],
            ].map(([label, value, detail], index) => (
              <div
                key={label}
                className={`py-5 sm:px-6 ${index % 2 === 0 ? 'border-r border-border' : ''} ${
                  index > 1 ? 'border-t border-border sm:border-t-0' : ''
                } ${index > 0 ? 'sm:border-l sm:border-border' : ''}`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-text-sub">
                  {label}
                </p>
                <p className="locale-stat mt-2 text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
                  {value}
                </p>
                <p className="mt-1 text-[11px] text-text-sub">{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid gap-8 border-b border-border pb-8 sm:grid-cols-[1fr_24rem] sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              {t('home.gateway')}
            </p>
            <h2 className="locale-section-heading mt-3 max-w-2xl text-3xl font-semibold tracking-[-0.04em] text-text-primary sm:text-5xl">
              {t('home.pathways')}
            </h2>
          </div>
          <p className="locale-copy text-sm leading-6 text-text-sub">
            {t('home.pathwaysDesc')}
          </p>
        </div>

        <div className="mt-8 grid gap-px overflow-hidden border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          <QuickActionCard
            number="01"
            title={t('card.rights.title')}
            description={t('card.rights.desc')}
            ctaText={t('card.rights.cta')}
            href="/rights"
            icon={<Shield className="h-5 w-5" />}
          />
          <QuickActionCard
            number="02"
            title={t('card.aid.title')}
            description={t('card.aid.desc')}
            ctaText={t('card.aid.cta')}
            href="/legal-aid"
            icon={<MapPin className="h-5 w-5" />}
          />
          <QuickActionCard
            number="03"
            title={t('card.howTo.title')}
            description={t('card.howTo.desc')}
            ctaText={t('card.howTo.cta')}
            href="/how-to"
            icon={<FileText className="h-5 w-5" />}
          />
          <QuickActionCard
            number="04"
            title={t('card.official.title')}
            description={t('card.official.desc')}
            ctaText={t('card.official.cta')}
            href="/sources"
            icon={<Building2 className="h-5 w-5" />}
          />
        </div>
      </section>

      <section className="border-y border-border bg-base">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-2">
          <div className="px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              {t('home.groundedAi')}
            </div>
            <h2 className="locale-section-heading mt-5 max-w-xl text-3xl font-semibold tracking-[-0.04em] text-text-primary sm:text-5xl">
              {t('assistant.title')}
            </h2>
            <p className="locale-copy mt-5 max-w-xl text-sm leading-7 text-text-secondary sm:text-base">
              {t('assistant.desc')}
            </p>

            <div className="mt-8 space-y-3">
              {[t('assistant.f1'), t('assistant.f2'), t('assistant.f3')].map((feature) => (
                <div key={feature} className="flex items-center gap-3 text-sm text-text-secondary">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
                  {feature}
                </div>
              ))}
            </div>

            <Link
              href="/assistant"
              className="locale-button mt-9 inline-flex items-center gap-2 rounded-md bg-accent px-5 py-3 text-sm font-semibold text-text-inverse transition-colors hover:bg-accent-muted active:scale-[0.98]"
            >
              {t('assistant.cta')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="border-t border-border bg-base px-4 py-16 sm:px-6 lg:border-l lg:border-t-0 lg:px-8 lg:py-24">
            <motion.div
              onPointerMove={handlePreviewPointerMove}
              onPointerLeave={resetPreview}
              style={{
                rotateX: shouldReduceMotion ? 0 : rotateX,
                rotateY: shouldReduceMotion ? 0 : rotateY,
                transformPerspective: 900,
              }}
              className="mx-auto max-w-lg border border-border bg-surface p-5 shadow-panel"
            >
              <div className="border-b border-border pb-4">
                <p className="text-sm font-semibold text-text-primary">NyayaMitra</p>
                <p className="text text-text-sub">Official-source guidance</p>
              </div>
              <div className="mt-5 ml-auto max-w-[85%] rounded-lg rounded-tr-sm bg-accent px-4 py-3 text-sm leading-6 text-text-inverse">
                I need to understand my rights at work.
              </div>
              <div className="mt-4 max-w-[90%] rounded-lg rounded-tl-sm border border-border bg-surface-elevated px-4 py-3 text-sm leading-6 text-text-secondary">
                I can help you identify the relevant labour protections and point you to the official rules.
              </div>
              <div className="mt-5 flex items-center gap-2 border-t border-border pt-4 text-xs text-text-sub">
                <ShieldCheck className="h-4 w-4 text-accent" />
                Responses cite official sources
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              {t('home.contentPolicy')}
            </p>
            <h2 className="locale-section-heading mt-3 text-3xl font-semibold tracking-[-0.04em] text-text-primary sm:text-4xl">
              {t('home.officialRepositories')}
            </h2>
            <p className="locale-copy mt-4 text-sm leading-6 text-text-sub">
              {t('home.sourcePolicy')}
            </p>
          </div>

          <div className="border-t border-border">
            {[
              ['NALSA Legal Aid', 'nalsa.gov.in', 'https://nalsa.gov.in', 'Primary Source'],
              ['India Code Portal', 'indiacode.nic.in', 'https://indiacode.nic.in', 'Statutory Act'],
              ['Karnataka SLSA', 'karnataka.nalsa.gov.in', 'https://karnataka.nalsa.gov.in', 'State SLSA'],
              ['e-Courts National', 'ecourts.gov.in', 'https://ecourts.gov.in', 'Judicial System'],
            ].map(([name, domain, href, type]) => (
              <a
                key={domain}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group grid gap-3 border-b border-border py-5 transition-colors hover:text-accent sm:grid-cols-[1fr_1fr_auto] sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-text-primary group-hover:text-accent">{name}</p>
                  <p className="mt-1 text-xs text-text-sub">{domain}</p>
                </div>
                <p className="text-xs uppercase tracking-[0.12em] text-text-sub">{type}</p>
                <ExternalLink className="h-4 w-4 text-text-sub transition-colors group-hover:text-accent" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
