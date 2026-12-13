// Isolated component-test adapter. Never imported by application code.
export function createSupabaseBrowserClient() {
  return { auth: {
    getUser: async () => ({ data: { user: { email: "synthetic@example.test" } }, error: null }),
    signInWithPassword: async () => {
      const response = await fetch("http://localhost:8000/fixture/reauth", { method: "POST" });
      return { error: response.ok ? null : { message: "Synthetic rejection" } };
    },
  } };
}
