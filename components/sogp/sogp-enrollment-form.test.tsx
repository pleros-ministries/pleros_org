// @vitest-environment happy-dom
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// The year-of-birth list is built from today's year when the module loads, so
// pin the clock first to keep the snapshots stable from one year to the next.
vi.hoisted(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T09:00:00.000Z"));
});

const search = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => search.params,
}));

const analytics = vi.hoisted(() => ({ trackSogpEvent: vi.fn() }));
vi.mock("@/components/sogp/sogp-analytics", () => analytics);

import { SogpEnrollmentForm } from "@/components/sogp/sogp-enrollment-form";

const FILL_IN = "Please fill in the highlighted fields before completing your enrolment.";

function normalise(html: string) {
  // React's useId values (base-ui inputs) shift with render order.
  return html.replace(/_r_[0-9a-z]+_|:r[0-9a-z]+:/g, "<id>");
}

function renderForm({ ref }: { ref?: string } = {}) {
  search.params = new URLSearchParams(ref ? { ref } : {});
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const user = userEvent.setup();
  const view = render(
    <QueryClientProvider client={client}>
      <SogpEnrollmentForm defaultCountryCode="NG" />
    </QueryClientProvider>,
  );
  return { user, ...view };
}

type Deferred = {
  resolve: (value: { ok: boolean; body: unknown }) => void;
};

let fetchMock: ReturnType<typeof vi.fn>;
let assign: ReturnType<typeof vi.fn<(url: string | URL) => void>>;
let pending: Deferred[] = [];

function respondWith(ok: boolean, body: unknown) {
  fetchMock.mockImplementationOnce(async () => ({
    ok,
    json: async () => body,
  }));
}

function respondLater() {
  let resolve!: Deferred["resolve"];
  const promise = new Promise<{ ok: boolean; body: unknown }>((r) => {
    resolve = r;
  });
  const deferred = { resolve };
  pending.push(deferred);
  fetchMock.mockImplementationOnce(async () => {
    const { ok, body } = await promise;
    return { ok, json: async () => body };
  });
  return deferred;
}

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  assign = vi.fn<(url: string | URL) => void>();
  vi.spyOn(window.location, "assign").mockImplementation(assign);
  analytics.trackSogpEvent.mockClear();
});

afterEach(async () => {
  for (const deferred of pending) {
    await act(async () => deferred.resolve({ ok: true, body: {} }));
  }
  pending = [];
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^First name/), "Ada");
  await user.type(screen.getByLabelText(/^Surname\/Last name/), "Obi");
  await user.type(screen.getByLabelText(/^Email address/), "ada@example.com");
  await user.type(screen.getByLabelText(/^Phone number/), "08031234567");
  await user.selectOptions(screen.getByLabelText(/^State\/Province\/Region/), "Lagos");
  await user.selectOptions(screen.getByLabelText(/^Year of birth/), "1990");
  await user.click(screen.getByLabelText("Female"));
  await user.selectOptions(screen.getByLabelText(/^How did you hear about us\?/), "facebook");
  await user.click(screen.getByLabelText("Yes"));
}

describe("SogpEnrollmentForm: first view", () => {
  test("shows every field neutral, with asterisks on the required ones", () => {
    const { container } = renderForm();

    expect(screen.getByRole("button", { name: "Continue setup" })).toBeEnabled();
    expect(screen.getByRole("link", { name: "Already enrolled? Log in" })).toHaveAttribute(
      "href",
      "/login?returnTo=/dashboard/sogp",
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(container.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);

    // Ten required labels carry the asterisk; the optional referral code does not.
    const marks = container.querySelectorAll('span[aria-hidden="true"].ml-0\\.5');
    expect(marks).toHaveLength(10);
    expect(screen.getByText("Referral code").querySelector("span")).toBeNull();
    expect(
      screen.getByText("Would you like to receive SOGP updates via WhatsApp?").querySelector(
        'span[aria-hidden="true"]',
      ),
    ).not.toBeNull();

    expect(screen.getByText(/Your information is kept private/)).toBeInTheDocument();
  });

  test("empty selects are muted and turn strong with a blue chevron once chosen", async () => {
    const { user } = renderForm();
    const birthYear = screen.getByLabelText(/^Year of birth/);
    const chevron = () => birthYear.parentElement!.querySelector("svg")!;

    expect(birthYear).toHaveClass("text-[var(--color-text-muted)]");
    expect(chevron()).toHaveClass("text-[var(--color-text-muted)]");

    await user.selectOptions(birthYear, "1990");
    expect(birthYear).toHaveClass("text-[var(--color-text-strong)]");
    expect(chevron()).toHaveClass("text-[var(--color-brand-blue)]");
  });

  test("Nigeria picks a state from a list; another country types its region", async () => {
    const { user } = renderForm();
    const region = screen.getByLabelText(/^State\/Province\/Region/);
    expect(region.tagName).toBe("SELECT");
    expect(within(region).getByRole("option", { name: "Select state" })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/^Country of residence/), "GH");
    const typed = screen.getByLabelText(/^State\/Province\/Region/);
    expect(typed.tagName).toBe("INPUT");
  });

  test("hides the referral code box for people who came by a shared link", () => {
    renderForm({ ref: "ABC123" });
    expect(screen.queryByLabelText("Referral code")).toBeNull();
  });

  test("asks for the source only when Other is chosen, and clears it when it isn't", async () => {
    const { user } = renderForm();
    const source = screen.getByLabelText(/^How did you hear about us\?/);
    expect(screen.queryByLabelText(/^Tell us how you heard about us/)).toBeNull();

    await user.selectOptions(source, "other");
    await user.type(screen.getByLabelText(/^Tell us how you heard about us/), "A poster");
    await user.selectOptions(source, "facebook");
    expect(screen.queryByLabelText(/^Tell us how you heard about us/)).toBeNull();

    await user.selectOptions(source, "other");
    expect(screen.getByLabelText(/^Tell us how you heard about us/)).toHaveValue("");
  });

  test("snapshot: first view", () => {
    const { container } = renderForm();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });
});

describe("SogpEnrollmentForm: validation on submit only", () => {
  test("leaving a field empty and moving on stays neutral", async () => {
    const { user, container } = renderForm();
    await user.click(screen.getByLabelText(/^First name/));
    await user.tab();
    await user.tab();
    expect(container.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);
    expect(screen.queryByText("Enter your first name.")).toBeNull();
  });

  test("an incomplete submit shows every error, the message, and focuses the first one", async () => {
    const { user, container } = renderForm();
    await user.click(screen.getByRole("button", { name: "Continue setup" }));

    expect(screen.getByRole("alert")).toHaveTextContent(FILL_IN);
    expect(screen.getByText("Enter your first name.")).toBeInTheDocument();
    expect(screen.getByText("Enter your surname.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid phone number.")).toBeInTheDocument();
    expect(
      screen.getByText("State, province or region of residence is required."),
    ).toBeInTheDocument();
    expect(screen.getByText("Year of birth is required.")).toBeInTheDocument();
    expect(screen.getByText("Select male or female.")).toBeInTheDocument();
    expect(screen.getByText("Select how you heard about us.")).toBeInTheDocument();

    const firstName = screen.getByLabelText(/^First name/);
    expect(firstName).toHaveFocus();
    expect(firstName).toHaveAttribute("aria-invalid", "true");
    expect(firstName).toHaveAttribute("aria-describedby", "first-name-error");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(analytics.trackSogpEvent).toHaveBeenCalledWith("sogp_enrolment_started");
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("focuses a later field when the earlier ones are filled", async () => {
    const { user } = renderForm();
    await user.type(screen.getByLabelText(/^First name/), "Ada");
    await user.type(screen.getByLabelText(/^Surname\/Last name/), "Obi");
    await user.type(screen.getByLabelText(/^Email address/), "ada@example.com");
    await user.type(screen.getByLabelText(/^Phone number/), "08031234567");
    await user.selectOptions(screen.getByLabelText(/^State\/Province\/Region/), "Lagos");
    await user.selectOptions(screen.getByLabelText(/^Year of birth/), "1990");
    await user.click(screen.getByLabelText("Male"));
    await user.selectOptions(screen.getByLabelText(/^How did you hear about us\?/), "facebook");
    await user.click(screen.getByRole("button", { name: "Continue setup" }));

    expect(screen.getByLabelText("Yes")).toHaveFocus();
    expect(screen.getByRole("group", { name: /WhatsApp/ })).toHaveAttribute("aria-invalid", "true");
  });

  test("fixing a field after a failed submit clears its error as you type", async () => {
    const { user } = renderForm();
    await user.click(screen.getByRole("button", { name: "Continue setup" }));
    await user.type(screen.getByLabelText(/^First name/), "Ada");
    expect(screen.queryByText("Enter your first name.")).toBeNull();
    expect(screen.getByText("Enter your surname.")).toBeInTheDocument();
  });

  test("an empty Other source is required once Other is chosen", async () => {
    const { user } = renderForm();
    await fillValid(user);
    await user.selectOptions(screen.getByLabelText(/^How did you hear about us\?/), "other");
    await user.click(screen.getByRole("button", { name: "Continue setup" }));
    const other = screen.getByLabelText(/^Tell us how you heard about us/);
    expect(other).toHaveFocus();
    expect(other).toHaveAttribute("aria-describedby", "referral-source-other-error");
    expect(screen.getByText("Tell us how you heard about us.")).toBeInTheDocument();
  });
});

describe("SogpEnrollmentForm: sending", () => {
  test("posts the form with the link's tracking, shows the sending state, then redirects", async () => {
    const { user, container } = renderForm();
    window.history.replaceState(null, "", "/sogp/enrol?utm_source=fb&ref=XYZ");
    await fillValid(user);
    await user.type(screen.getByLabelText("Referral code"), "CODE1");
    const deferred = respondLater();

    await user.click(screen.getByRole("button", { name: "Continue setup" }));

    const sending = await screen.findByRole("button", { name: "Sending verification code" });
    expect(sending).toBeDisabled();
    expect(normalise(container.innerHTML)).toMatchSnapshot();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/sogp/enrol/start");
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({
      firstName: "Ada",
      lastName: "Obi",
      email: "ada@example.com",
      phone: "+2348031234567",
      phoneCountryCode: "NG",
      country: "Nigeria",
      countryCode: "NG",
      region: "Lagos",
      birthYear: "1990",
      gender: "female",
      referralSource: "facebook",
      referralSourceOther: "",
      referralCode: "CODE1",
      whatsappConsent: "yes",
      utmSource: "fb",
      utmMedium: null,
      ref: "XYZ",
    });

    pending = pending.filter((entry) => entry !== deferred);
    await act(async () => deferred.resolve({ ok: true, body: { redirectTo: "/verify" } }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("/verify"));
    expect(analytics.trackSogpEvent).toHaveBeenCalledWith("sogp_email_verification_sent");
    window.history.replaceState(null, "", "/");
  });

  test("someone already enrolled goes to setup by default", async () => {
    const { user } = renderForm();
    await fillValid(user);
    respondWith(true, { alreadyEnrolled: true });
    await user.click(screen.getByRole("button", { name: "Continue setup" }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("/setup"));
    expect(analytics.trackSogpEvent).toHaveBeenCalledWith("sogp_already_enrolled");
  });

  test("server field errors show inline with the fill-in message, and clear on edit", async () => {
    const { user, container } = renderForm();
    await fillValid(user);
    respondWith(false, { errors: { email: "That email is already in use." } });
    await user.click(screen.getByRole("button", { name: "Continue setup" }));

    expect(await screen.findByText("That email is already in use.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(FILL_IN);
    const button = screen.getByRole("button", { name: "Continue setup" });
    await vi.waitFor(() => expect(button).toBeEnabled());
    expect(normalise(container.innerHTML)).toMatchSnapshot();

    await user.type(screen.getByLabelText(/^Email address/), "m");
    expect(screen.queryByText("That email is already in use.")).toBeNull();
  });

  test("a server message shows as given", async () => {
    const { user } = renderForm();
    await fillValid(user);
    respondWith(false, { error: "Enrolment is closed for now." });
    await user.click(screen.getByRole("button", { name: "Continue setup" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enrolment is closed for now.");
  });

  test("an unexplained failure asks to try again", async () => {
    const { user } = renderForm();
    await fillValid(user);
    respondWith(false, {});
    await user.click(screen.getByRole("button", { name: "Continue setup" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We could not start account setup. Try again.",
    );
    expect(assign).not.toHaveBeenCalled();
  });
});

describe("dropdown arrows", () => {
  test("each select draws one chevron: its own, with the app-wide arrow turned off", () => {
    const { container } = renderForm();
    for (const id of ["region", "birthYear", "referralSource"]) {
      const select = container.querySelector(`select#${id}`);
      if (!select) continue;
      expect(select).toHaveAttribute("data-select-chevron", "external");
      expect(select.parentElement!.querySelectorAll("svg")).toHaveLength(1);
    }
  });
});
