import { ShieldCheck, Scale } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'

export type LegalDocument = 'terms' | 'privacy' | null

export function LegalModal({
  doc,
  onClose,
}: {
  doc: LegalDocument
  onClose: () => void
}) {
  const isTerms = doc === 'terms'

  return (
    <Modal
      open={Boolean(doc)}
      onClose={onClose}
      title={isTerms ? 'Ellipse Terms of Service' : 'Ellipse Privacy Policy'}
      description={
        isTerms
          ? 'Platform expectations for founders, investors, and operators.'
          : 'How Ellipse collects, stores, and protects workspace data.'
      }
      size="lg"
    >
      {isTerms ? (
        <div className="space-y-4 text-[13px] leading-[1.75] text-muted">
          <div className="flex items-start gap-2.5 rounded-[14px] border border-line bg-panel/50 p-3.5">
            <Scale className="mt-0.5 size-4 shrink-0 text-brand" />
            <p className="text-[12px] text-ink">
              Ellipse provides a workspace for founders to publish company profiles, connect with
              backers, and organize ecosystem help requests.
            </p>
          </div>
          <section>
            <h3 className="text-[13px] font-semibold text-ink">1. Account &amp; verification</h3>
            <p className="mt-1">
              You are responsible for keeping your credentials secure and providing accurate
              information about startups you represent. Publishing, funding commitments, and help
              requests require a verified email when verification is enforced.
            </p>
          </section>
          <section>
            <h3 className="text-[13px] font-semibold text-ink">2. Funding commitments</h3>
            <p className="mt-1">
              Depending on deployment configuration, commitments are either recorded as platform
              pledges or settled via hosted Stripe Checkout webhooks. Ellipse is not a broker-dealer
              or investment adviser; all parties are responsible for their own due diligence and
              securities compliance.
            </p>
          </section>
          <section>
            <h3 className="text-[13px] font-semibold text-ink">3. Annual plans &amp; domains</h3>
            <p className="mt-1">
              Starter ($199/year) and Advanced ($999/year) plans are billed annually when online
              subscription billing is enabled. Custom domains require verified DNS ownership before
              traffic is routed.
            </p>
          </section>
        </div>
      ) : (
        <div className="space-y-4 text-[13px] leading-[1.75] text-muted">
          <div className="flex items-start gap-2.5 rounded-[14px] border border-line bg-panel/50 p-3.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            <p className="text-[12px] text-ink">
              Draft startups remain private to their owner. Passwords are hashed with scrypt and
              sessions use HttpOnly cookies.
            </p>
          </div>
          <section>
            <h3 className="text-[13px] font-semibold text-ink">1. Information we store</h3>
            <p className="mt-1">
              We store your account name, email, profile bio, startup details you submit, funding
              pledge records, help request messages, and uploaded brand assets or pitch decks.
            </p>
          </section>
          <section>
            <h3 className="text-[13px] font-semibold text-ink">2. Public vs. private data</h3>
            <p className="mt-1">
              Published startup profiles, team facts, and public funding progress appear on Explore
              and startup profile pages. Draft startups, account credentials, and private dashboard
              inbox threads stay restricted to authenticated owners.
            </p>
          </section>
          <section>
            <h3 className="text-[13px] font-semibold text-ink">3. Security &amp; deletion</h3>
            <p className="mt-1">
              You can edit or delete any startup you own directly from your dashboard at any time,
              removing its associated funding and help request records.
            </p>
          </section>
        </div>
      )}
    </Modal>
  )
}
