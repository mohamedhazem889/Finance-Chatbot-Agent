import './style.css';
export const metadata = { title: 'Finance AI', description: 'Stock research assistant' };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
