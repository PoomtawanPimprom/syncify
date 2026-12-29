import { act, render, screen, waitFor } from "@testing-library/react";
import App from "./App";

// Every request fails, as it does when the backend is down or refuses access
beforeEach(() => {
  localStorage.clear();
  window.matchMedia = ((query: string) => ({
    matches: false, media: query, addListener() {}, removeListener() {},
    addEventListener() {}, removeEventListener() {},
  })) as any;
  global.fetch = jest.fn(async () => (
    { status: 500, ok: false, json: async () => ({ error: "unavailable" }) } as Response
  ));
});

const open = async (path: string) => {
  window.history.pushState(null, "", path);
  await act(async () => {
    render(<App />);
  });
};

const privatePages = [
  "/dashboard", "/myProject", "/workspace", "/team", "/createteam",
  "/profile", "/payment", "/paymentHistory", "/calendar",
];

test.each([...privatePages, "/projectPage"])("%s asks a visitor to log in", async (path) => {
  await open(path);
  expect(window.location.pathname).toBe("/login");
});

test.each(privatePages)("%s survives failing requests", async (path) => {
  localStorage.setItem("token", "t");
  localStorage.setItem("userId", "1");
  await open(path);
  await waitFor(() => expect(global.fetch).toHaveBeenCalled());
  expect(window.location.pathname).toBe(path);
  expect(document.querySelector(".router")).not.toBeEmptyDOMElement();
});

test("opening a project URL without choosing a project goes to the dashboard", async () => {
  localStorage.setItem("token", "t");
  await open("/projectPage");
  expect(window.location.pathname).toBe("/dashboard");
});

test("the landing page is public", async () => {
  await open("/");
  expect(window.location.pathname).toBe("/");
  expect(screen.queryByLabelText(/password/i)).toBeNull();
});
