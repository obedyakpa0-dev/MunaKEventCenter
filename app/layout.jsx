import './globals.css';
import SiteFrame from './site-frame';

export const metadata = {
  title: { default: 'MunaK Event Centre | Ablekuma, Accra', template: '%s | MunaK Event Centre' },
  description: 'Discover MunaK Event Centre in Ablekuma New Town, Accra. Explore the venue and make an event enquiry.',
  openGraph: { title: 'MunaK Event Centre', description: 'A place to gather in Ablekuma New Town, Accra.', images: ['/og-card.svg'], type: 'website' },
  twitter: { card: 'summary_large_image', title: 'MunaK Event Centre', description: 'A place to gather in Ablekuma New Town, Accra.', images: ['/og-card.svg'] },
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function RootLayout({ children }) {
  return <html lang="en"><body><SiteFrame>{children}</SiteFrame></body></html>;
}
