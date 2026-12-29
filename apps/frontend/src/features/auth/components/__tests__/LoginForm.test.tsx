/**
 * @file features/auth/components/__tests__/LoginForm.test.tsx
 * @description Tests for LoginForm (Epic 52 / Story 52-4): the notice is announced via role="alert" (WCAG) and comes
 * from the server's error code or a 429; the typed email is kept after a failed attempt.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginForm } from "../LoginForm";
import { AuthError } from "../../utils/authErrors";

const { loginMock } = vi.hoisted(() => ({ loginMock: vi.fn() }));

vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ login: loginMock }),
}));

async function submit(email: string) {
  const user = userEvent.setup();
  render(<LoginForm />);
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), "wrong-password");
  await user.click(screen.getByRole("button", { name: /sign in/i }));
}

describe("LoginForm", () => {
  beforeEach(() => {
    loginMock.mockReset();
  });

  it("shows the wrong-password notice from the INVALID_CREDENTIALS code and keeps the email", async () => {
    loginMock.mockRejectedValue(new AuthError(401, "INVALID_CREDENTIALS", "Login failed"));
    await submit("user@example.com");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("That email and password do not match.");
    expect(screen.getByLabelText("Email")).toHaveValue("user@example.com");
  });

  it("shows the rate-limit notice on a 429 and keeps the email", async () => {
    loginMock.mockRejectedValue(new AuthError(429, "RATE_LIMIT_EXCEEDED", "Login failed"));
    await submit("user@example.com");

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many tries. Wait a minute.");
    expect(screen.getByLabelText("Email")).toHaveValue("user@example.com");
  });

  it("falls back to the generic notice for a failure with no known code", async () => {
    loginMock.mockRejectedValue(new Error("Network down"));
    await submit("user@example.com");

    expect(await screen.findByRole("alert")).toHaveTextContent("Login failed");
  });

  it("calls onClose from the Close control on the title row", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<LoginForm onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows no alert before a failed submission", () => {
    render(<LoginForm />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("labels the secondary link to the register form as Create account", () => {
    render(<LoginForm onSwitchToRegister={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument();
  });
});
