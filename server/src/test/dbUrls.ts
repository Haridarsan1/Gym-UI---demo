/** The test database (`ember_test`), never the development one: the contract suite empties its tables. Override with the same names the server uses. */
export const TEST_ADMIN_URL = process.env.TEST_ADMIN_DATABASE_URL ?? "postgres://ember_owner:ember_owner_dev@127.0.0.1:54329/ember_test";
export const TEST_APP_URL = process.env.TEST_DATABASE_URL ?? "postgres://ember_app:ember_app_dev@127.0.0.1:54329/ember_test";
/** The Postgres superuser of the local container: used only to create and drop scratch databases for the "migrations apply to an empty database" test. */
export const TEST_SUPER_URL = process.env.TEST_SUPERUSER_URL ?? "postgres://postgres:postgres_dev_only@127.0.0.1:54329/postgres";
