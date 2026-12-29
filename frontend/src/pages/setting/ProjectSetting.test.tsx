import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProjectSetting from "./ProjectSetting";

const answers: Record<string, unknown> = {
  "/users/getProject/1": { ID: 1, ProjectSettingID: 5 },
  "/users/getProject/2": { ID: 2, ProjectSettingID: 6 },
  "/background/bySettingID/5": { ID: 10 },
  "/background/bySettingID/6": { ID: 11 },
  "/font/bySettingID/5": { ID: 1 },
  "/font/bySettingID/6": { ID: 3 },
  "/fonts": [{ ID: 1, Font: "Arial" }, { ID: 3, Font: "Serif" }],
  "/backgrounds": [],
};

const writes = () =>
  (global.fetch as jest.Mock).mock.calls.filter(([, init]) => init.method !== "GET");

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, "");
    return { status: 200, ok: true, json: async () => ({ data: answers[path] ?? {} }) } as Response;
  });
});

// Keyed by project, the way ProjectPage renders it
const settingsOf = (id: number) => (
  <ProjectSetting key={id} projectId={id} showModal onClose={() => {}} />
);

const save = async () => {
  await waitFor(() => expect(screen.getByRole("combobox")).toHaveValue("3"));
  expect(writes()).toHaveLength(0);
  await act(async () => {
    fireEvent.click(screen.getByText("Save change"));
  });
};

const expectOnlyProject2Saved = () => {
  expect(writes()).toHaveLength(1);
  const [url, init] = writes()[0];
  expect(url).toMatch(/\/updateSetting\?projectId=2$/);
  expect(JSON.parse(init.body)).toEqual({ FontID: 3, BackgroundID: 11 });
  expect(screen.getByText("Update setting successful")).toBeInTheDocument();
};

test.each([["another project", "1"], ["nothing", ""]])(
  "saves the open project when localStorage holds %s",
  async (_, stored) => {
    if (stored) localStorage.setItem("projectId", stored);
    render(settingsOf(2));
    await save();
    expectOnlyProject2Saved();
  }
);

test("switching project does not carry settings over", async () => {
  const { rerender } = render(settingsOf(1));
  await waitFor(() => expect(screen.getByRole("combobox")).toHaveValue("1"));
  rerender(settingsOf(2));
  await save();
  expectOnlyProject2Saved();
});
