import { RootDocument } from '@/components/layout/RootDocument';
import { rootMetadata } from '@/lib/metadata';

export const metadata = rootMetadata;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
