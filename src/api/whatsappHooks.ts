import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { OpenWhatsAppInput } from "@/api/whatsapp";
import { useSession } from "@/app/SessionContext";

const whatsappApi = () => import("@/api/whatsapp");

/** Mutation hook to log and open a pre-filled WhatsApp message link for a member. */
export function useOpenWhatsApp() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: OpenWhatsAppInput) => (await whatsappApi()).openWhatsApp(session, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["owner"] });
      void qc.invalidateQueries({ queryKey: ["desk"] });
      void qc.invalidateQueries({ queryKey: ["audit"] });
    },
  });
}
