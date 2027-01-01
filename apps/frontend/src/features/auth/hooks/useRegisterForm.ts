/**
 * @file features/auth/hooks/useRegisterForm.ts
 * @description Form state, password rules and submit flow for the registration
 * form. Owns the field values, the notice and the in-flight flag; the component
 * renders them and wires `onSuccess`. Calls `register` from AuthContext (no
 * `apiClient`).
 */

import { useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types/auth";
import { authNotice } from "../utils/authErrors";

export type UseRegisterFormOptions = {
  onSuccess?: (user: User) => void;
};

export type UseRegisterFormResult = {
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  confirmPassword: string;
  setConfirmPassword: (value: string) => void;
  displayName: string;
  setDisplayName: (value: string) => void;
  error: string;
  isLoading: boolean;
  handleSubmit: (e: FormEvent) => Promise<void>;
};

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

export function useRegisterForm({ onSuccess }: UseRegisterFormOptions = {}): UseRegisterFormResult {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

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

  return {
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    displayName,
    setDisplayName,
    error,
    isLoading,
    handleSubmit,
  };
}
