/**
 * RegisterForm component - User registration interface
 * Styled to match app theme (#646cff primary color, dark mode)
 */

import { useState, FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types/auth";
import { Alert, Input } from "@coji831/spine-react";
import { Button } from "shared/components";
import { authNotice } from "../utils/authErrors";
import "./AuthForm.css";

type RegisterFormProps = {
  onSwitchToLogin?: () => void;
  /** Called by the Close control on the title row (Epic 52 / Story 52-4: Close goes to `/`). */
  onClose?: () => void;
  /** Called with the created account once the form has been accepted. */
  onSuccess?: (user: User) => void;
};

export function RegisterForm({ onSwitchToLogin, onClose, onSuccess }: RegisterFormProps) {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const validatePassword = (pwd: string): string | null => {
    if (pwd.length < 8) {
      return "Password must be at least 8 characters";
    }
    if (!/[A-Z]/.test(pwd)) {
      return "Password must contain at least 1 uppercase letter";
    }
    if (!/[a-z]/.test(pwd)) {
      return "Password must contain at least 1 lowercase letter";
    }
    if (!/\d/.test(pwd)) {
      return "Password must contain at least 1 digit";
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    // Validate passwords match
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    // Validate password strength
    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    setIsLoading(true);

    try {
      const created = await register({
        email,
        password,
        displayName: displayName.trim() || undefined,
      });
      onSuccess?.(created);
    } catch (err) {
      setError(authNotice(err, "Registration failed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="flex flex-col gap-md p-md min-w-0 w-full" onSubmit={handleSubmit}>
      {/* h1: the form owns the page title (the page renders no PageHeader and no top bar) */}
      <div className="flex items-center gap-sm">
        {onClose && (
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        )}
        <h1 className="text-primary font-2xl fw-600 tracking-tight m-0">Create account</h1>
      </div>

      <div>
        <label htmlFor="email" className="auth-form-label text-secondary font-sm fw-500">
          Email
        </label>
        <Input
          id="email"
          type="email"
          className="p-sm transition-normal w-full font-md text-primary bg-surface-dark radius-md"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          disabled={isLoading}
        />
      </div>

      <div>
        <label htmlFor="password" className="auth-form-label text-secondary font-sm fw-500">
          Password
        </label>
        <Input
          id="password"
          type="password"
          className="p-sm transition-normal w-full font-md text-primary bg-surface-dark radius-md"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          aria-describedby="password-rule"
          required
          disabled={isLoading}
        />
      </div>

      <div>
        <label htmlFor="confirmPassword" className="auth-form-label text-secondary font-sm fw-500">
          Confirm password
        </label>
        <Input
          id="confirmPassword"
          type="password"
          className="p-sm transition-normal w-full font-md text-primary bg-surface-dark radius-md"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          required
          disabled={isLoading}
        />
      </div>

      <div>
        <label htmlFor="displayName" className="auth-form-label text-secondary font-sm fw-500">
          Display name (optional)
        </label>
        <Input
          id="displayName"
          type="text"
          className="p-sm transition-normal w-full font-md text-primary bg-surface-dark radius-md"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          autoComplete="nickname"
          disabled={isLoading}
        />
      </div>

      <p id="password-rule" className="font-sm text-secondary m-0">
        At least 8 characters, with upper case, lower case and a number.
      </p>

      {error && (
        <div role="alert">
          <Alert tone="neutral" title={error} />
        </div>
      )}

      <Button
        variant="primary"
        size="lg"
        className="w-full"
        type="submit"
        loading={isLoading}
        disabled={isLoading}
      >
        {isLoading ? "Creating account..." : "Create account"}
      </Button>

      {onSwitchToLogin && (
        <Button variant="secondary" onClick={onSwitchToLogin}>
          Sign in instead
        </Button>
      )}
    </form>
  );
}
