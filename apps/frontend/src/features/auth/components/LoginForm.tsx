/**
 * LoginForm component - User login interface
 * Styled to match app theme (#646cff primary color, dark mode)
 */

import { useState, FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { Alert, Input } from "@coji831/spine-react";
import { Button } from "shared/components";
import { authNotice } from "../utils/authErrors";
import "./AuthForm.css";

type LoginFormProps = {
  onSwitchToRegister?: () => void;
  /** Called by the Close control on the title row (Epic 52 / Story 52-4: Close goes to `/`). */
  onClose?: () => void;
  onSuccess?: () => void;
};

export function LoginForm({ onSwitchToRegister, onClose, onSuccess }: LoginFormProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await login({ email, password });
      onSuccess?.();
    } catch (err) {
      setError(authNotice(err, "Login failed"));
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
        <h1 className="text-primary font-2xl fw-600 tracking-tight m-0">Sign in</h1>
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
          autoComplete="current-password"
          required
          disabled={isLoading}
        />
      </div>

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
        {isLoading ? "Logging in..." : "Sign in"}
      </Button>

      {onSwitchToRegister && (
        <Button variant="secondary" onClick={onSwitchToRegister}>
          Create account
        </Button>
      )}
    </form>
  );
}
