/**
 * @file features/auth/hooks/useLoginForm.ts
 * @description Form state and submit flow for the sign-in form. Owns the field
 * values, the notice and the in-flight flag; the component renders them and
 * wires `onSuccess`. Calls `login` from AuthContext (no `apiClient`).
 */

import { useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { authNotice } from "../utils/authErrors";

export type UseLoginFormOptions = {
  onSuccess?: () => void;
};

export type UseLoginFormResult = {
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  error: string;
  isLoading: boolean;
  handleSubmit: (e: FormEvent) => Promise<void>;
};

export function useLoginForm({ onSuccess }: UseLoginFormOptions = {}): UseLoginFormResult {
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

  return { email, setEmail, password, setPassword, error, isLoading, handleSubmit };
}
