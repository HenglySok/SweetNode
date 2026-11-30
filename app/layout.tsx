import type { Metadata, Viewport } from 'next';
import AppFrame from './AppFrame';
import './globals.css';

export const metadata: Metadata = {
  title: 'SweetNotes',
  description: 'Handwriting and note-taking workspace',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'SweetNotes' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppFrame>{children}</AppFrame></body></html>;
}
