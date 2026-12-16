import type { Metadata } from 'next';
import PolicyPage from '@/components/PolicyPage';
import { SupportContent } from '@/components/PolicyContents';
export const metadata:Metadata={title:'Contact and Support | Luffillion',description:'Contact Luffillion for account, gameplay and purchase support.'};
export default function SupportPage(){return <PolicyPage title="Contact and Support" eyebrow="SEND A TRANSPONDER SNAIL"><SupportContent /></PolicyPage>}
