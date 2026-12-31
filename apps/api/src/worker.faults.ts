import "./config/env";
import { assertFaultsEnvironment } from "./lib/faultsGuard";

// The worker for fault checks. Refuses to start anywhere but the
// finapse_faults environment, before anything connects to a database.
assertFaultsEnvironment();
void import("./worker");
