/**
 * Limit how long this process can block others in the database, and be blocked.
 * Call it before the first query, because Postgres applies it per connection.
 *
 * A worker that freezes while saving keeps its rows locked. Without the first
 * limit, the worker that takes over waits for as long as the freeze lasts.
 * The second covers locks held by something else, such as a frozen API: the
 * sync fails, and is tried again later.
 */
export function limitDatabaseLocks() {
  process.env.PGOPTIONS =
    "-c idle_in_transaction_session_timeout=30s -c lock_timeout=30s";
}
