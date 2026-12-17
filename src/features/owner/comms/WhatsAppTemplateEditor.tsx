import { useRef, useState } from "react";
import { X } from "lucide-react";
import { useCommsActions } from "@/api/ownerHooks";
import type { WhatsAppTemplateView } from "@/api/communications";
import { isApiError } from "@/api/errors";
import { Button3D } from "@/design/Button3D";
import { Field, inputClass } from "@/design/Field";
import { useToast } from "@/design/Toast";
import { fillTemplate, MAX_WHATSAPP_CHARS, validateWhatsAppTemplate, whatsappTemplateDef } from "@/domain/whatsapp";

/** Owner editor for one WhatsApp template with live preview and character count. */
export function WhatsAppTemplateEditor({
  t,
  canEdit,
  onClose,
}: {
  t: WhatsAppTemplateView;
  canEdit: boolean;
  onClose: () => void;
}) {
  const { whatsappTemplate } = useCommsActions();
  const toast = useToast();
  const [body, setBody] = useState(t.body);
  const [tried, setTried] = useState(false);
  const [failure, setFailure] = useState<string>();
  const key = useRef(`wtpl-${crypto.randomUUID()}`);
  const def = whatsappTemplateDef(t.id)!;
  const error = validateWhatsAppTemplate(body);
  const preview = fillTemplate(body, t.sample);

  const save = async (nextBody: string, reset = false) => {
    setTried(true);
    setFailure(undefined);
    if (!reset && error) return;
    try {
      await whatsappTemplate.mutateAsync({ id: t.id, body: nextBody, key: key.current });
      toast({
        title: reset ? "Back to Ember’s wording" : "WhatsApp wording saved",
        description: "Staff will use this wording when opening WhatsApp.",
        tone: "success",
      });
      onClose();
    } catch (e) {
      setFailure(isApiError(e) ? e.message : "We couldn’t save the wording. Try again.");
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save(body);
      }}
      noValidate
      aria-label={`WhatsApp: ${t.title}`}
      className="flex min-h-full flex-col"
    >
      <header className="flex items-start justify-between gap-3 px-5 pb-2 pt-5">
        <div>
          <h2 className="text-xl font-bold">{t.title}</h2>
          <p className="mt-1 text-sm text-clay-muted">{t.about}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-clay-muted hover:bg-clay-canvas"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>
      <div className="flex-1 space-y-4 px-5 pb-6">
        <Field label="Message" error={tried ? error ?? undefined : undefined}>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            readOnly={!canEdit}
            className={`${inputClass} py-2.5`}
          />
        </Field>
        <p className="text-xs text-clay-muted">
          <span className="tabular">{body.length}</span> / {MAX_WHATSAPP_CHARS} characters
        </p>

        <div className="rounded-2xl border border-clay-line bg-clay-canvas p-3.5">
          <p className="text-xs font-semibold text-clay-muted">Live preview</p>
          {preview.ok ? (
            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-clay-ink">{preview.text}</p>
          ) : (
            <p role="alert" className="mt-1.5 text-sm font-semibold text-status-danger-fg">
              {preview.error}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-clay-muted">Variables</p>
          <ul className="space-y-1 text-xs text-clay-muted">
            {t.placeholders.map((p) => (
              <li key={p.key}>
                <code className="rounded bg-clay-canvas px-1.5 py-0.5 font-mono text-clay-ink">{`{${p.key}}`}</code>{" "}
                {p.about}
              </li>
            ))}
          </ul>
        </div>

        {failure && (
          <p role="alert" className="rounded-2xl bg-status-danger-bg px-4 py-3 text-sm font-semibold text-status-danger-fg">
            {failure}
          </p>
        )}

        {canEdit && (
          <div className="flex flex-wrap gap-3 pt-2">
            <Button3D type="submit" variant="ember" size="md" disabled={whatsappTemplate.isPending}>
              {whatsappTemplate.isPending ? "Saving…" : "Save wording"}
            </Button3D>
            {t.custom && (
              <Button3D
                type="button"
                variant="white"
                size="md"
                disabled={whatsappTemplate.isPending}
                onClick={() => void save(def.body, true)}
              >
                Reset to default
              </Button3D>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
