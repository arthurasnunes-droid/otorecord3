
import React from 'react';

export const MEDICAL_PRIMARY = '#2563eb';

export const OtoIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" stroke="currentColor" strokeWidth="4" />
    <path d="M50 25V45" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    <rect x="42" y="25" width="16" height="24" rx="8" fill="currentColor" />
    <path d="M35 70C35 55 65 55 65 70C65 80 50 85 50 85" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    <path d="M50 45C50 60 30 60 30 70" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    <path d="M50 45C50 60 70 60 70 70" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const DEFAULT_SHORTCUTS = {
  toggleRecording: 'F5',
  copyClipboard: 'F6'
};
