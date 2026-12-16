import type { Metadata } from 'next';
import PolicyPage from '@/components/PolicyPage';
import { TermsContent } from '@/components/PolicyContents';
export const metadata:Metadata={title:'Terms of Service | Luffillion',description:'The terms for playing Luffillion.'};
export default function TermsPage(){return <PolicyPage title="Terms of Service" eyebrow="THE CAPTAIN’S AGREEMENT"><TermsContent /></PolicyPage>}
