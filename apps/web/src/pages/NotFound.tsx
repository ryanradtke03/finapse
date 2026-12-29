import { AuthLayout } from "../components/layout/AuthLayout";
import { ButtonLink } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";

export default function NotFound() {
  const { user } = useAuth();

  return (
    <AuthLayout
      title="We can't find that page"
      description="The link may be old, or the address may have a typo."
    >
      <title>Page not found | Finapse</title>
      {user ? (
        <ButtonLink to="/dashboard">Go to dashboard</ButtonLink>
      ) : (
        <ButtonLink to="/">Go to the home page</ButtonLink>
      )}
    </AuthLayout>
  );
}
