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

const open = async (path: string, state?: object) => {
  window.history.pushState(state ? { usr: state, key: "test", idx: 0 } : null, "", path);
  await act(async () => {
    render(<App />);
  });
};

const privatePages = [
  "/week", "/dashboard", "/myProject", "/workspace", "/team", "/createteam",
  "/profile", "/payment", "/paymentHistory", "/paymentHistory/edit/1", "/calendar",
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

test("a chosen project survives failing requests", async () => {
  localStorage.setItem("token", "t");
  localStorage.setItem("userId", "1");
  await open("/projectPage", { projectID: 7 });
  expect(window.location.pathname).toBe("/projectPage");
  expect(localStorage.getItem("projectId")).toBe("7");
  expect(document.querySelector(".router")).not.toBeEmptyDOMElement();
});

test.each(["/dashboard", "/myProject"])("%s says so when the project list cannot be loaded", async (path) => {
  localStorage.setItem("token", "t");
  localStorage.setItem("userId", "1");
  const team = { ID: 5, TeamName: "Team" };
  const answers: [RegExp, unknown][] = [
    [/listProjects/, null],
    [/getWorkspaceTeamID/, [{ ID: 3, WorkspaceName: "Workspace" }]],
    [/\/user\/1$/, { ID: 1, FullName: "Ada Lovelace", ProfilePic: "" }],
    [/team(?!Status)/i, [{ ID: 1, TeamID: 5, UserID: 1, Team: team }]],
    [/./, []],
  ];
  global.fetch = jest.fn(async (url: RequestInfo | URL) => {
    const data = answers.find(([pattern]) => pattern.test(String(url)))![1];
    return {
      status: data ? 200 : 500, ok: !!data,
      json: async () => (data ? { data } : { error: "unavailable" }),
    } as Response;
  });
  await open(path);
  expect(await screen.findByText("Fetch Failed")).toBeInTheDocument();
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
  screen.getAllByRole("link", { name: "สมัครใช้ฟรี" }).forEach((link) => expect(link).toHaveAttribute("href", "/register"));
  expect(screen.getByRole("link", { name: "เข้าสู่ระบบ" })).toHaveAttribute("href", "/login");
  // The example is a picture of the product: nothing to open, nothing to load
  expect(screen.getByText("ส่งวันนี้")).toBeInTheDocument();
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getAllByRole("link")).toHaveLength(4);
  expect(global.fetch).not.toHaveBeenCalled();
});
