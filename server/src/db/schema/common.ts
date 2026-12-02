import { bigint, customType, date, timestamp } from "drizzle-orm/pg-core";

/**
 * Column helpers. Dates in the domain are ISO strings (`2026-11-17`) and instants are ISO date-times, so `date` columns are read as strings and instants
 * as `Date` (the repository turns them back into ISO strings). `timestamptz` keeps the instant, not the offset the client sent (BACKEND.md, deviations).
 * Money is whole paise in a `bigint` read as a number: no amount in the app comes near 2^53.
 */
export const instant = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
export const day = (name: string) => date(name, { mode: "string" });
export const paise = (name: string) => bigint(name, { mode: "number" });

/** A jsonb column typed as `T`: for nested values a port returns inside one record, until a module normalises them into tables. */
export const json = <T>(name: string) => customType<{ data: T; driverData: unknown }>({ dataType: () => "jsonb" })(name);
