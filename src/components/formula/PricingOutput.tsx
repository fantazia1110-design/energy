'use client';
import React,{memo} from 'react';

export const PricingOutput = memo(function PricingOutput({
  label,
  value,
  icon,
  tone = 'plain',
  big,
  tip,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  tone?: 'plain' | 'good' | 'bad' | 'key' | 'deep' | 'deepRed' | 'deepAmber';
  big?: boolean;
  tip?: string;
}) {
  return (
    <div
      className={`bravo-pp-out pps-out pps-out-${tone}${big ? ' is-big' : ''}`}
      title={tip}
    >
      <span className="pps-out-strip" />
      {icon && (
        <span className="pps-auto-6">{icon}</span>
      )}
      <span className={`pps-out-label${big ? ' is-big' : ''}`}>{label}</span>
      <span className={`pps-out-value${big ? ' is-big' : ''}`}>
        {value}
      </span>
    </div>
  );
});

