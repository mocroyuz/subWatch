import { legal } from '../../data/legal'
import { ContactEmail, LegalDocument, LegalLink, type LegalSectionDef } from './LegalDocument'

const { editor, hosting } = legal
const or = (value: string) => value || 'To be completed before launch'

const sections: LegalSectionDef[] = [
  { id: 'publisher', title: 'Publisher', body: (
    <p>
      {legal.productName} is published by {or(editor.name)}.<br />
      Legal status: {or(editor.status)}<br />
      Address: {or(editor.address)}<br />
      Registration: {or(editor.registration)}<br />
      Publication director: {or(editor.publicationDirector || editor.name)}<br />
      Contact: <ContactEmail fallback="To be completed before launch" />
    </p>
  ) },
  { id: 'hosting', title: 'Hosting', body: (
    <p>
      Website host: {or(hosting.name)}<br />Address: {or(hosting.address)}<br />Website: {or(hosting.url)}<br />
      Database, authentication and file storage: Supabase (supabase.com).
    </p>
  ) },
  { id: 'more', title: 'Related documents', body: (
    <p><LegalLink to="/terms">Terms of Service</LegalLink> · <LegalLink to="/sales-terms">Terms of Sale</LegalLink> · <LegalLink to="/privacy">Privacy Policy</LegalLink></p>
  ) },
]

export function LegalNoticePage() {
  return <LegalDocument title="Legal notice" intro={`Who publishes and hosts ${legal.productName}.`} sections={sections} />
}
