import type { Metadata } from 'next';
import PolicyPage from '@/components/PolicyPage';
import { PrivacyContent } from '@/components/PolicyContents';
export const metadata:Metadata={title:'Privacy Policy | Luffillion',description:'How Luffillion handles information.'};
export default function PrivacyPage(){return <PolicyPage title="Privacy Policy" eyebrow="YOUR INFORMATION"><PrivacyContent /></PolicyPage>}
