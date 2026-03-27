"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type AuthMode = "login" | "signup" | "forgot";
type SocialProvider = "google" | "apple";

type LoginPayload = {
  email: string;
  password: string;
};

type SignupPayload = {
  name: string;
  email: string;
  password: string;
};

type ResetPayload = {
  email: string;
};

type AuthFormValues = {
  name: string;
  email: string;
  password: string;
};

const signupSchema = z.object({
  name: z.string().min(2, "Add your full name."),
  email: z.string().email("Enter a valid email."),
  password: z.string().min(6, "Use at least 6 characters."),
});

const loginSchema = z.object({
  name: z.string(),
  email: z.string().email("Enter a valid email."),
  password: z.string().min(6, "Use at least 6 characters."),
});

const forgotSchema = z.object({
  name: z.string(),
  email: z.string().email("Enter a valid email."),
  password: z.string(),
});

export function AuthScreen({
  onLogin,
  onSignup,
  onReset,
  onOAuth,
}: {
  onLogin: (payload: LoginPayload) => Promise<string | null>;
  onSignup: (payload: SignupPayload) => Promise<string | null>;
  onReset: (payload: ResetPayload) => Promise<string | null>;
  onOAuth: (provider: SocialProvider) => Promise<string | null>;
}) {
  const [mode, setMode] = useState<AuthMode>("signup");
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [oauthPending, setOauthPending] = useState<SocialProvider | null>(null);

  const schema = useMemo(() => (mode === "signup" ? signupSchema : mode === "login" ? loginSchema : forgotSchema), [mode]);
  const form = useForm<AuthFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "" },
  });

  useEffect(() => {
    form.reset({ name: "", email: "", password: "" });
    setServerError(null);
    setOauthPending(null);
  }, [form, mode]);

  const headline = mode === "signup" ? "Shared money, made softer" : mode === "login" ? "Welcome back" : "Reset your password";
  const description = mode === "signup"
    ? "A premium mobile-first expense app for couples, friends, and groups who want clarity without friction."
    : mode === "login"
      ? "Everything stays in sync across the groups you share."
      : "Enter your email and we will send a reset link through Supabase Auth.";

  return (
    <div className="mx-auto grid min-h-screen w-full max-w-6xl items-center gap-8 px-4 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 px-1 sm:px-6">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-[image:var(--hero-gradient)] text-2xl shadow-[var(--card-shadow)]">
          <Sparkles className="h-6 w-6 text-[color:var(--foreground)]" />
        </div>
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Fairshare</p>
          <h1 className="max-w-lg text-4xl font-semibold tracking-tight text-[color:var(--foreground)] sm:text-5xl">{headline}</h1>
          <p className="max-w-lg text-base leading-7 text-[color:var(--muted-foreground)]">{description}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["Fast splits", "Equal, exact, and percentage calculations update instantly."],
            ["Emotionally easy", "Balances stay calm, clear, and less awkward to talk about."],
            ["Beautiful anywhere", "Light, dark, and system themes feel intentional and premium."],
          ].map(([title, body]) => (
            <Card key={title} className="bg-[color:var(--surface-elevated)]">
              <CardContent className="space-y-2 p-5">
                <p className="font-medium text-[color:var(--foreground)]">{title}</p>
                <p className="text-sm leading-6 text-[color:var(--muted-foreground)]">{body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="mx-auto max-w-md overflow-hidden bg-[color:var(--surface-elevated)]">
          <CardContent className="space-y-6 p-6 sm:p-7">
            <div className="grid grid-cols-3 rounded-full bg-[color:var(--secondary)] p-1">
              {(["signup", "login", "forgot"] as AuthMode[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMode(value)}
                  className={value === mode ? "rounded-full bg-[color:var(--card)] px-4 py-2 text-sm font-medium text-[color:var(--foreground)] shadow-sm" : "rounded-full px-4 py-2 text-sm font-medium text-[color:var(--muted-foreground)]"}
                >
                  {value === "signup" ? "Sign up" : value === "login" ? "Log in" : "Forgot"}
                </button>
              ))}
            </div>

            {mode !== "forgot" ? (
              <div className="space-y-3">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full"
                  disabled={form.formState.isSubmitting || oauthPending !== null}
                  onClick={async () => {
                    setServerError(null);
                    setOauthPending("google");
                    const error = await onOAuth("google");
                    if (error) {
                      setServerError(error);
                      setOauthPending(null);
                    }
                  }}
                >
                  {oauthPending === "google" ? "Opening Google..." : "Continue with Google"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full"
                  disabled={form.formState.isSubmitting || oauthPending !== null}
                  onClick={async () => {
                    setServerError(null);
                    setOauthPending("apple");
                    const error = await onOAuth("apple");
                    if (error) {
                      setServerError(error);
                      setOauthPending(null);
                    }
                  }}
                >
                  {oauthPending === "apple" ? "Opening Apple..." : "Continue with Apple"}
                </Button>
                <div className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">
                  <span className="h-px flex-1 bg-[color:var(--border)]" />
                  <span>or use email</span>
                  <span className="h-px flex-1 bg-[color:var(--border)]" />
                </div>
              </div>
            ) : null}

            <AnimatePresence mode="wait">
              <motion.form
                key={mode}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
                onSubmit={form.handleSubmit(async (values) => {
                  setServerError(null);
                  const nextError = mode === "signup"
                    ? await onSignup({ name: values.name, email: values.email, password: values.password })
                    : mode === "login"
                      ? await onLogin({ email: values.email, password: values.password })
                      : await onReset({ email: values.email });
                  setServerError(nextError);
                })}
              >
                {mode === "signup" ? (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[color:var(--foreground)]">Name</label>
                    <Input placeholder="How should your profile appear?" {...form.register("name")} />
                    <FieldError message={form.formState.errors.name?.message} />
                  </div>
                ) : null}

                <div className="space-y-2">
                  <label className="text-sm font-medium text-[color:var(--foreground)]">Email</label>
                  <Input type="email" placeholder="you@example.com" {...form.register("email")} />
                  <FieldError message={form.formState.errors.email?.message} />
                </div>

                {mode !== "forgot" ? (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[color:var(--foreground)]">Password</label>
                    <div className="relative">
                      <Input type={showPassword ? "text" : "password"} placeholder="Enter your password" {...form.register("password")} className="pr-12" />
                      <button type="button" onClick={() => setShowPassword((current) => !current)} className="absolute inset-y-0 right-3 my-auto h-9 w-9 rounded-full text-[color:var(--muted-foreground)] transition hover:bg-[color:var(--secondary)]">
                        {showPassword ? <EyeOff className="mx-auto h-4 w-4" /> : <Eye className="mx-auto h-4 w-4" />}
                      </button>
                    </div>
                    <FieldError message={form.formState.errors.password?.message} />
                  </div>
                ) : null}

                {serverError ? <FieldError message={serverError} /> : null}

                <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting || oauthPending !== null}>
                  {form.formState.isSubmitting ? "Please wait..." : mode === "signup" ? "Create account" : mode === "login" ? "Log in" : "Send reset email"}
                </Button>
              </motion.form>
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.section>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-[color:var(--danger)]">{message}</p>;
}
