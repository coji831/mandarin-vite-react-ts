/**
 * @file features/auth/components/__tests__/RegisterForm.test.tsx
 * @description Tests for RegisterForm (Epic 52 / Story 52-4): a taken email and a rate limit each show a notice
 * from the server's code or status, keep the typed email, and a success calls `onSuccess`.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RegisterForm } from "../RegisterForm";
import { AuthError } from "../../utils/authErrors";

const { registerMock } = vi.hoisted(() => ({ registerMock: vi.fn() }));

vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ register: registerMock }),
}));

const VALID_PASSWORD = "Aa1b".repeat(2).slice(0, 8);

async function fillAndSubmit(onSuccess?: () => void) {
  const user = userEvent.setup();
  render(<RegisterForm onSuccess={onSuccess} />);
  await user.type(screen.getByLabelText("Email"), "new@example.com");
  await user.type(screen.getByLabelText("Password"), VALID_PASSWORD);
  await user.type(screen.getByLabelText("Confirm password"), VALID_PASSWORD);
  await user.click(screen.getByRole("button", { name: /create account/i }));
}

describe("RegisterForm", () => {
  beforeEach(() => {
    registerMock.mockReset();
  });

  it("shows the taken-email notice from the USER_EXISTS code and keeps the email", async () => {
    registerMock.mockRejectedValue(new AuthError(409, "USER_EXISTS", "Registration failed"));
    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That email already has an account.",
    );
    expect(screen.getByLabelText("Email")).toHaveValue("new@example.com");
  });

  it("shows the rate-limit notice on a 429 and keeps the email", async () => {
    registerMock.mockRejectedValue(
      new AuthError(429, "RATE_LIMIT_EXCEEDED", "Registration failed"),
    );
    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many tries. Wait a minute.");
    expect(screen.getByLabelText("Email")).toHaveValue("new@example.com");
  });

  it("calls onClose from the Close control on the title row", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<RegisterForm onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onSuccess once the account is created", async () => {
    const onSuccess = vi.fn();
    registerMock.mockResolvedValue(undefined);
    await fillAndSubmit(onSuccess);

    expect(registerMock).toHaveBeenCalledWith({
      email: "new@example.com",
      password: VALID_PASSWORD,
      displayName: undefined,
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("uses the wireframe labels for the optional name and the confirmation", () => {
    render(<RegisterForm onSwitchToLogin={vi.fn()} />);
    expect(screen.getByLabelText("Display name (optional)")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in instead" })).toBeInTheDocument();
  });
});
