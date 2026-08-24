export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-4xl font-bold text-foreground mb-6">Privacy Policy</h1>
        <section className="space-y-6 text-muted-foreground">
          <p>
            TalxBird respects your privacy and is committed to protecting your personal information.
          </p>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Information We Collect</h2>
            <p>
              We collect account details, profile information, resume data, and payment details for subscription processing. We store only the information required to deliver our services.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">How We Use Your Data</h2>
            <p>
              We use your data to match you with jobs, enable recruiter communication, process payments, and improve platform performance.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Security</h2>
            <p>
              We protect your data with encryption in transit, secure authentication, and access controls. File uploads are stored in secure cloud storage.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Third Parties</h2>
            <p>
              We may share limited information with third-party services like payment processors and cloud storage providers to deliver our platform.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Your Rights</h2>
            <p>
              You can access, update, or delete your personal data by contacting our support team or using the account settings pages.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
