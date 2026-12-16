import type { Metadata } from 'next';
import PolicyPage from '@/components/PolicyPage';
import { RefundsContent } from '@/components/PolicyContents';
export const metadata:Metadata={title:'Refund Policy | Luffillion',description:'Refund information for Luffillion purchases.'};
export default function RefundsPage(){return <PolicyPage title="Refund Policy" eyebrow="PURCHASE INFORMATION"><RefundsContent /></PolicyPage>}
