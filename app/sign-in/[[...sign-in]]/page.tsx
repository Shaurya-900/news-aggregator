import { SignIn } from "@clerk/nextjs";

// The [[...sign-in]] "optional catch-all" segment lets Clerk own every
// sub-route it needs (verification, factor-two, etc.) under /sign-in.
export default function SignInPage() {
  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: "2rem" }}>
      <SignIn />
    </div>
  );
}
