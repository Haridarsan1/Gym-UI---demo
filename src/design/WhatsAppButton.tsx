import { MessageCircle } from "lucide-react";
import { isApiError } from "@/api/errors";
import type { OpenWhatsAppInput } from "@/api/whatsapp";
import { useOpenWhatsApp } from "@/api/whatsappHooks";
import { useCan } from "@/app/SessionContext";
import { Button3D } from "@/design/Button3D";
import { useToast } from "@/design/Toast";
import { Tooltip } from "@/design/Tooltip";
import { normalizeIndianPhone } from "@/domain/whatsapp";

/**
 * Staff-only "Send on WhatsApp" button. Never shown to members or roles without `message.send`.
 * Disabled with a tooltip when the member has no valid phone number. Logs before opening `wa.me`
 * in a new tab with `noopener`.
 */
export function WhatsAppButton({
  target,
  phone,
  memberName,
  size = "md",
  label = "Send on WhatsApp",
  tooltipAlign = "center",
  onClickBefore,
}: {
  target: OpenWhatsAppInput;
  phone: string | null | undefined;
  memberName: string;
  size?: "md" | "lg";
  label?: string;
  tooltipAlign?: "center" | "end";
  onClickBefore?: (e: React.MouseEvent) => void;
}) {
  const canSend = useCan()("message.send");
  const openWa = useOpenWhatsApp();
  const toast = useToast();

  if (!canSend) return null;

  const validPhone = normalizeIndianPhone(phone) !== null;

  if (!validPhone) {
    return (
      <Tooltip label="No valid phone number on file" align={tooltipAlign}>
        <span className="inline-flex">
          <Button3D
            type="button"
            variant="white"
            size={size}
            disabled
            aria-label={`${label}: ${memberName} (no valid phone number)`}
            onClick={onClickBefore}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {label}
          </Button3D>
        </span>
      </Tooltip>
    );
  }

  const handleClick = async (e: React.MouseEvent) => {
    onClickBefore?.(e);
    try {
      const res = await openWa.mutateAsync(target);
      window.open(res.url, "_blank", "noopener");
    } catch (err) {
      toast({
        title: "Couldn’t open WhatsApp",
        description: isApiError(err) ? err.message : "Try again.",
        tone: "error",
      });
    }
  };

  return (
    <Button3D
      type="button"
      variant="white"
      size={size}
      disabled={openWa.isPending}
      aria-label={`${label}: ${memberName}`}
      onClick={(e) => void handleClick(e)}
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      {label}
    </Button3D>
  );
}
