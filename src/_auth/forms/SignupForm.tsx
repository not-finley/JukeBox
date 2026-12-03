import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useForm } from "react-hook-form";
import { PASSWORD_MIN_LENGTH, SignupValidation } from "@/lib/validation";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useSignInAccount } from "@/lib/react-query/queriesAndMutations";
import { createUserAccount, isUsernameTaken } from "@/lib/supabase/api";
import { trackEvent } from "@/lib/analytics";
import { friendlyAuthError } from "@/lib/auth/errors";
import OAuthButtons from "@/components/shared/OAuthButtons";

import Logo from "@/components/shared/Logo";
const FIELDS = {
  name: { label: "Name", type: "text", autoComplete: "name" },
  username: { label: "Username", type: "text", autoComplete: "username" },
  email: { label: "Email", type: "email", autoComplete: "email" },
  password: { label: "Password", type: "password", autoComplete: "new-password" },
} as const;

const FIELD_NAMES = Object.keys(FIELDS) as (keyof typeof FIELDS)[];

const SignupForm = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof SignupValidation>>({
    resolver: zodResolver(SignupValidation),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      password: "",
    },
  });

  const redirectTo = location.state?.from || "/home";

  const { mutateAsync: signInAccount } = useSignInAccount();
  const isSubmitting = form.formState.isSubmitting;

  async function onSubmit(values: z.infer<typeof SignupValidation>) {
    try {
      if (await isUsernameTaken(values.username)) {
        form.setError("username", { message: "That username is taken" });
        return;
      }

      await createUserAccount({
        email: values.email,
        password: values.password,
        name: values.name,
        username: values.username,
      });
      trackEvent("sign_up", { method: "email" });

      const session = await signInAccount({ email: values.email, password: values.password });

      if (!session) {
        toast({ title: "Account created", description: "Please sign in to continue." });
        navigate("/sign-in", { replace: true });
        return;
      }

      form.reset();
      navigate("/welcome", { replace: true, state: { next: redirectTo } });
    } catch (error) {
      console.error("Signup error:", error);
      toast({ title: "Sign up failed", description: friendlyAuthError(error) });
    }
  }

  return (
    <Form {...form}>
      <div className="w-full max-w-md mx-auto flex flex-col items-center">
        <Logo className="h-10 w-auto" />

        <h2 className="h3-bold md:h2-bold pt-3 sm:pt-6 text-center">Create a new account</h2>
        <p className="text-light-3 small-medium md:base-regular text-center">
          Enter your details to start reviewing.
        </p>

        <div className="w-full mt-4">
          <OAuthButtons redirectAfterAuth={redirectTo} />
        </div>

        <div className="flex items-center gap-3 w-full mt-4">
          <div className="h-px flex-1 bg-gray-800" />
          <span className="text-xs uppercase text-gray-400">or sign up with email</span>
          <div className="h-px flex-1 bg-gray-800" />
        </div>

        {/* Reduced gap-5 to gap-3 for compact layout on short screens */}
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-3 w-full mt-3">
          {FIELD_NAMES.map((name) => {
            const { label, type, autoComplete } = FIELDS[name];
            const isPassword = name === "password";
            return (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormLabel className="text-xs">{label}</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input
                          type={isPassword && showPassword ? "text" : type}
                          autoComplete={autoComplete}
                          autoCapitalize={name === "name" ? "words" : "none"}
                          spellCheck={false}
                          className={`shad-input h-10 ${isPassword ? "pr-10" : ""}`}
                          {...field}
                        />
                      </FormControl>
                      {isPassword && (
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-light-3 hover:text-light-1"
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      )}
                    </div>
                    {isPassword && !form.formState.errors.password && (
                      <p className="text-[10px] text-gray-400">At least {PASSWORD_MIN_LENGTH} characters.</p>
                    )}
                    <FormMessage className="text-[10px]" />
                  </FormItem>
                )}
              />
            );
          })}

          <Button type="submit" disabled={isSubmitting} className="shad-button_primary mt-2">
            {isSubmitting ? "Creating account..." : "Sign up"}
          </Button>

          <p className="text-[11px] text-gray-400 text-center">
            By signing up you agree to our{" "}
            <Link to="/privacy" className="underline hover:text-gray-300">
              Privacy Policy
            </Link>
            .
          </p>

          <p className="text-small-regular text-light-2 text-center mt-1">
            Already have an account?
            <Link
              to="/sign-in"
              className="text-accent-500 text-small-semibold ml-1 underline hover:text-accent-400"
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </Form>
  );
};

export default SignupForm;
