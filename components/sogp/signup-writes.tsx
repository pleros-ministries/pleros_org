"use client";
import { createContext, useContext } from "react";

import type { EnrollmentFormValues } from "./sogp-enrollment-form/enrollment-form-model";

/** Answers already filled in, so the demo can be walked through without typing. */
export type SignupSample = {
  enrollment: Partial<EnrollmentFormValues>;
  /** As typed, without the country code. */
  phone: string;
  code: string;
  password: string;
  reasons: string[];
  question: string;
};

export type SignupWrites = {
  /** Sends one sign-up step to its API route. */
  send: (path: string, body: Record<string, unknown>) => Promise<Response>;
  /** Opens the next step. Null means the page's own way of getting there. */
  go: ((href: string) => void) | null;
  sample: SignupSample | null;
};

const real: SignupWrites = {
  send: (path, body) => fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  go: null,
  sample: null,
};

/**
 * How the sign-up screens save and move on. The site uses the real API routes;
 * /demo/sign-up swaps in answers of its own, so nothing leaves the browser.
 */
const SignupWritesContext = createContext<SignupWrites>(real);
export const SignupWritesProvider = SignupWritesContext.Provider;
export const useSignupWrites = () => useContext(SignupWritesContext);
