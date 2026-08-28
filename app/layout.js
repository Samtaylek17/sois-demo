import './globals.css';

export const metadata = {
  title: 'SOIS · Strategic Operating Intelligence System',
  description: 'An interactive multi-agent strategy lab for evidence-grounded hiring and pricing decisions.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
