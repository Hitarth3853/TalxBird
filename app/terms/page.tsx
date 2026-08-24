export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-4xl font-bold text-foreground mb-6">Terms of Service</h1>
        <section className="space-y-6 text-muted-foreground">
          <p>
            Welcome to TalxBird. By using our platform, you agree to comply with these Terms of Service.
          </p>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Use of the Platform</h2>
            <p>
              TalxBird provides job search, recruiter connectivity, resume management, and AI-powered tools. You may use the platform for lawful and professional purposes only.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">User Responsibilities</h2>
            <p>
              You are responsible for keeping your account secure and for all activity that occurs under your account. Do not share login credentials or use the platform to post fraudulent or harmful content.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Payments and Subscriptions</h2>
            <p>
              Paid plans are processed through Stripe. Plans renew automatically until cancelled. Refunds are handled according to the payment policies described on the pricing page.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Limitation of Liability</h2>
            <p>
              TalxBird is not responsible for the content or outcome of job applications. We make a best-effort to provide accurate services, but cannot guarantee employment or hiring decisions.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Changes to Terms</h2>
            <p>
              We may update these terms from time to time. Continued use of the platform after updates means you accept the new terms.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
