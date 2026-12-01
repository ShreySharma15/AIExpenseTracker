import { signIn } from "./actions";
import { Button } from "@/components/ui/button";
import Image from "next/image";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ failed?: string; expired?: string }>;
}) {
  const { failed, expired } = await searchParams;
  return (
    <main className="login-page">
      <div className="card login-card">
        <div className="brand">
          <Image
            src="/stash-icon.svg"
            alt=""
            width={48}
            height={48}
            unoptimized
          />
          <span>Stash</span>
        </div>
        <h1>Your money, a little clearer.</h1>
        <p className="muted">Sign in to your private expense workspace.</p>
        {failed && (
          <p role="alert" className="mb-4 text-sm text-red-800">
            Sign-in failed. Check your email and password.
          </p>
        )}
        {expired && (
          <p role="status" className="notice">
            Your session expired. Sign in again to open your private workspace.
          </p>
        )}
        <form action={signIn}>
          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="username"
              maxLength={254}
              required
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <Button type="submit">Sign in</Button>
        </form>
        <p className="muted" style={{ marginTop: 24, fontSize: 12 }}>
          Owner access only · No public signup
        </p>
      </div>
    </main>
  );
}
