import type { Principal } from "@/domain/permissions";

/** Who is calling: what the permission checks need. The service layer looks the user up again by `userId` and does not trust the other fields. */
export interface Session extends Principal {
  name: string;
}
