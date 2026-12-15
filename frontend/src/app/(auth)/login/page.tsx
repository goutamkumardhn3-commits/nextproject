
import LoginForm from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-white">

      {/* Left branding section */}
      <section className="hidden lg:flex flex-col justify-between bg-slate-950 p-12 text-white">

        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold">
              E
            </div>
            <span className="text-xl font-semibold">
              EnterpriseHub
            </span>
          </div>
        </div>

        <div className="max-w-lg">
          <p className="text-blue-400 font-medium mb-4">
            ENTERPRISE MANAGEMENT PLATFORM
          </p>

          <h1 className="text-5xl font-bold leading-tight">
            Manage your business with confidence.
          </h1>

          <p className="mt-6 text-slate-400 text-lg">
            Secure access to your workspace,
            teams and business operations.
          </p>
        </div>

        <p className="text-sm text-slate-500">
          © 2026 EnterpriseHub. All rights reserved.
        </p>
      </section>

      {/* Right login section */}
      <section className="flex items-center justify-center p-6 sm:p-12">

        <div className="w-full max-w-md">

          <div className="lg:hidden mb-10">
            <h2 className="text-2xl font-bold text-slate-900">
              EnterpriseHub
            </h2>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900">
              Welcome back
            </h2>

            <p className="text-slate-500 mt-2">
              Sign in to access your account.
            </p>
          </div>

          <LoginForm />

          <p className="text-center text-xs text-slate-400 mt-10">
            Protected by enterprise-grade security.
          </p>

        </div>
      </section>
    </main>
  );
}
