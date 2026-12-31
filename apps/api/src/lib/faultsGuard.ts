const FAULTS_DATABASE = "finapse_faults";

/**
 * Throws unless the program is using Plaid's Sandbox and the finapse_faults
 * database. Call it first in anything that breaks syncs on purpose or writes
 * made-up rows, because a variable missing from .env.faults is filled in from
 * .env, which can point at real banks.
 */
export function assertFaultsEnvironment(
  env: NodeJS.ProcessEnv = process.env,
): void {
  if (env.PLAID_ENV !== "sandbox") {
    throw new Error(
      `PLAID_ENV must be "sandbox" here, not "${env.PLAID_ENV ?? ""}".`,
    );
  }

  const database = getDatabaseName(env.DATABASE_URL);
  if (database !== FAULTS_DATABASE) {
    throw new Error(
      `DATABASE_URL must point at "${FAULTS_DATABASE}" here, not "${database}".`,
    );
  }
}

// Never puts the URL in an error, because it holds the password.
function getDatabaseName(url: string | undefined): string {
  if (!url || !URL.canParse(url)) return "";
  return new URL(url).pathname.slice(1);
}
