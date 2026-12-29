'use client';

import React from 'react';
import Link from 'next/link';

type Variant = 'primary' | 'secondary' | 'agent' | 'danger' | 'ghost';

// Board 08 UI RULES: primary action is filled attested blue; secondary is hairline.
// Agent ink is reserved for agent-affordance actions (WHO, board 06).
// Red only means REJECTED.
const variants: Record<Variant, string> = {
  primary: 'bg-consul-attested text-white hover:bg-consul-attested/85 font-semibold',
  secondary:
    'bg-transparent text-consul-secondary border border-consul-hairline hover:text-consul-ink hover:border-consul-muted font-medium',
  agent: 'bg-consul-agent text-consul-panel hover:bg-consul-agent/85 font-semibold',
  danger:
    'bg-transparent border border-consul-rejected/50 text-consul-rejected-text hover:bg-consul-rejected/10 font-semibold',
  ghost: 'bg-transparent text-consul-secondary hover:text-consul-ink font-medium',
};

const sizes = {
  sm: 'px-2.5 py-1.5 text-[12px] rounded-lg gap-1.5',
  md: 'px-4 py-2 text-xs rounded-xl gap-2',
  lg: 'px-5 py-3 text-sm rounded-xl gap-2',
};

export interface CdsButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: keyof typeof sizes;
  href?: string;
  target?: string;
  rel?: string;
}

export default function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  href,
  ...rest
}: CdsButtonProps) {
  const cls = `inline-flex items-center justify-center transition disabled:opacity-40 disabled:cursor-not-allowed ${sizes[size]} ${variants[variant]} ${className}`;
  if (href) {
    const { type: _t, disabled: _d, ...linkRest } = rest;
    return (
      <Link href={href} className={cls} {...(linkRest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {rest.children}
      </Link>
    );
  }
  return <button className={cls} {...rest} />;
}
