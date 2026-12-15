'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface QuickActionCardProps {
  title: string;
  description: string;
  ctaText: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
  number?: string;
  className?: string;
}

export function QuickActionCard({
  title,
  description,
  ctaText,
  href,
  icon,
  badge,
  number,
  className,
}: QuickActionCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        'group flex min-h-[21rem] flex-col justify-between bg-surface p-6 transition-colors hover:bg-surface-elevated sm:p-7',
        className,
      )}
    >
      <motion.div
        className="flex h-full flex-col justify-between"
        whileTap={{ scale: 0.985 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.25 }}
      >
        <div>
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold tabular-nums tracking-[0.16em] text-text-sub">
              {number}
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-accent">
              {icon}
            </div>
          </div>
          {badge && (
            <span className="mt-5 inline-flex text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
              {badge}
            </span>
          )}
          <h3 className="locale-card-heading mt-10 text-xl font-semibold tracking-tight text-text-primary group-hover:text-accent">
            {title}
          </h3>
          <p className="locale-copy mt-3 text-sm leading-6 text-text-sub">{description}</p>
        </div>

        <div className="locale-button mt-8 flex items-center justify-between border-t border-border pt-4 text-xs font-semibold text-accent">
          <span>{ctaText}</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </div>
      </motion.div>
    </Link>
  );
}
