import { apiFetch, clearSession } from "./client";
import { DeleteCommentByCommentID } from "./comment/comment";
import { GetProjectById } from "./project/project";
import { DeleteWorkspaceByID } from "./workspace/workspace";

const respond = (status: number, body: unknown) =>
  ({ status, ok: status < 400, json: async () => body } as Response);

const sentToken = (call: number) =>
  (global.fetch as jest.Mock).mock.calls[call][1].headers.get("Authorization");

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn().mockResolvedValue(respond(200, { data: "1" }));
});

test("uses the token stored after the module was loaded", async () => {
  await GetProjectById(1);
  expect(sentToken(0)).toBeNull();

  localStorage.setItem("token", "fresh");
  await GetProjectById(1);
  expect(sentToken(1)).toBe("Bearer fresh");
});

test("deleting a workspace is authenticated", async () => {
  localStorage.setItem("token", "abc");
  await DeleteWorkspaceByID(5);
  expect(sentToken(0)).toBe("Bearer abc");
});

test("a failed delete is reported as a failure", async () => {
  (global.fetch as jest.Mock).mockResolvedValue(
    respond(400, { error: "nope" })
  );
  expect(await DeleteCommentByCommentID(1)).toEqual({
    status: false,
    message: "nope",
  });
});

test("clearSession removes the stored credentials", async () => {
  localStorage.setItem("token", "abc");
  localStorage.setItem("userId", "1");
  clearSession();
  expect(localStorage.getItem("token")).toBeNull();
  expect(localStorage.getItem("userId")).toBeNull();
  await apiFetch("http://x/y");
  expect(sentToken(0)).toBeNull();
});
