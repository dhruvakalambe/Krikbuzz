"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type AuthFormProps = {
  mode: "login" | "register";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === "register";
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    if (isRegister && password !== confirmPassword) {
      setMessage("Passwords do not match.");
      setIsError(true);
      return;
    }

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      setIsError(true);
      return;
    }

    setLoading(true);

    try {
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";

      const payload = isRegister
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await fetch(`${apiUrl}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid response received from the server.");
      }

      localStorage.setItem("krikbuzz_token", data.token);
      localStorage.setItem("krikbuzz_user", JSON.stringify(data.user));

      setMessage(isRegister ? "Account created successfully!" : "Login successful!");

      router.push("/");
      router.refresh();
    } catch (error) {
      setIsError(true);

      if (error instanceof TypeError) {
        setMessage("Unable to connect to the server. Please try again.");
      } else {
        setMessage(
          error instanceof Error ? error.message : "Something went wrong."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080d18] px-5 py-12 text-white">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-10 flex items-center justify-center gap-2">
          <span className="text-3xl">🏏</span>
          <span className="text-xl font-black">
            KRIKBUZZ <span className="text-emerald-400">LIVE</span>
          </span>
        </Link>

        <div className="rounded-3xl border border-white/10 bg-[#111b2b] p-7 shadow-2xl sm:p-9">
          <div className="mb-8 text-center">
            <p className="text-xs font-bold tracking-[0.25em] text-emerald-400">
              {isRegister ? "JOIN THE COMMUNITY" : "WELCOME BACK"}
            </p>

            <h1 className="mt-3 text-3xl font-black">
              {isRegister ? "Create Account" : "Sign In"}
            </h1>

            <p className="mt-3 text-sm text-slate-400">
              {isRegister
                ? "Create your account and experience cricket differently."
                : "Sign in to continue your cricket experience."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div>
                <label htmlFor="name" className="mb-2 block text-sm font-semibold text-slate-300">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-white/10 bg-[#182538] px-4 py-3.5 text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-300">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-[#182538] px-4 py-3.5 text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-300">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-white/10 bg-[#182538] px-4 py-3.5 text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            {isRegister && (
              <div>
                <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold text-slate-300">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-white/10 bg-[#182538] px-4 py-3.5 text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400"
                />
              </div>
            )}

            {message && (
              <div
                role="status"
                className={`rounded-xl border p-3 text-sm ${
                  isError
                    ? "border-red-400/20 bg-red-400/10 text-red-300"
                    : "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                }`}
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-500 py-3.5 font-bold text-[#06110d] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : isRegister
                  ? "Create My Account"
                  : "Sign In"}
            </button>
          </form>

          <div className="mt-7 text-center text-sm text-slate-400">
            {isRegister ? "Already have an account?" : "New to Krikbuzz Live?"}{" "}
            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-bold text-emerald-400 hover:text-emerald-300"
            >
              {isRegister ? "Sign In" : "Create Account"}
            </Link>
          </div>
        </div>

        <Link
          href="/"
          className="mt-7 block text-center text-sm text-slate-500 transition hover:text-white"
        >
          ← Back to Home
        </Link>
      </div>
    </main>
  );
}