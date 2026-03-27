"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FairShareLogo } from "@/components/shared/fairshare-logo";
import { AppleIcon, GoogleIcon } from "@/components/shared/brand-icons";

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
  name: z.string().min(2, "Add your name."),
  email: z.string().email("Enter a valid email."),
  password: z.string().min(6, "Use at least 6 characters."),
});

const loginSchema = z.object({
  name: z.string(),
  email: z.string().email("Enter a valid email."),
  password: z.string().min(6, "Enter your password."),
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

  const heading = mode === "signup" ? "Create your account" : mode === "login" ? "Welcome back" : "Reset password";
  const subtitle = mode === "signup" ? "Continue with email." : mode === "login" ? "Log in to FairShare." : "We’ll send a reset link.";

  return (
    <div className="mx-auto grid min-h-screen w-full max-w-6xl place-items-center px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Card className="relative overflow-hidden border border-[color:var(--border)] bg-[color:var(--surface-elevated)] shadow-[var(--card-shadow)]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,220,232,0.65),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(213,94,136,0.12),transparent_34%)] dark:bg-[radial-gradient(circle_at_top,rgba(126,84,113,0.34),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(236,139,176,0.12),transparent_34%)]" />
          <CardContent className="relative space-y-6 p-6 sm:p-7">
            <div className="space-y-3 text-center">
              <FairShareLogo size={44} className="justify-center" />
              <div>
                <p className="text-sm font-medium text-[color:var(--muted-foreground)]">FairShare</p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">{heading}</h1>
                <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{subtitle}</p>
              </div>
            </div>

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
                  className="w-full justify-center gap-2"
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
                  <GoogleIcon />
                  {oauthPending === "google" ? "Opening Google..." : "Continue with Google"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full justify-center gap-2"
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
                  <AppleIcon />
                  {oauthPending === "apple" ? "Opening Apple..." : "Continue with Apple"}
                </Button>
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
                    <Input placeholder="Your name" {...form.register("name")} />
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
                      <Input type={showPassword ? "text" : "password"} placeholder={mode === "signup" ? "Use a password you'll remember" : "Password"} {...form.register("password")} className="pr-12" />
                      <button type="button" onClick={() => setShowPassword((current) => !current)} className="absolute inset-y-0 right-3 my-auto h-9 w-9 rounded-full text-[color:var(--muted-foreground)] transition hover:bg-[color:var(--secondary)]">
                        {showPassword ? <EyeOff className="mx-auto h-4 w-4" /> : <Eye className="mx-auto h-4 w-4" />}
                      </button>
                    </div>
                    <FieldError message={form.formState.errors.password?.message} />
                  </div>
                ) : null}

                {serverError ? <FieldError message={serverError} /> : null}

                <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting || oauthPending !== null}>
                  {form.formState.isSubmitting ? "Please wait..." : mode === "signup" ? "Create account" : mode === "login" ? "Log in" : "Send reset link"}
                </Button>
              </motion.form>
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-[color:var(--danger)]">{message}</p>;
}
