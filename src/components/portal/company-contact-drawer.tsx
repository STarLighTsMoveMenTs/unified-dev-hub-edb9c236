import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ExternalLink, Loader2, Mail, Save, Trash2, X } from "lucide-react";
import type { ImportedCompany } from "@/data/imported-companies";
import {
  buildMailtoHref,
  deleteContactDraft,
  markDraftOpenedInMailClient,
  saveContactDraft,
  type ContactDraftRow,
} from "@/lib/contact-drafts.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function CompanyContactDrawer({
  company,
  existingDraft,
  isSignedIn,
  onClose,
}: {
  company: ImportedCompany;
  existingDraft: ContactDraftRow | null;
  isSignedIn: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const saveFn = useServerFn(saveContactDraft);
  const deleteFn = useServerFn(deleteContactDraft);
  const markOpenedFn = useServerFn(markDraftOpenedInMailClient);

  const [recipientEmail, setRecipientEmail] = useState(existingDraft?.recipient_email ?? "");
  const [subject, setSubject] = useState(
    existingDraft?.subject ?? `Anfrage zur Zusammenarbeit — ${company.name}`,
  );
  const [body, setBody] = useState(
    existingDraft?.body ??
      `Guten Tag,\n\nwir prüfen aktuell eine mögliche Zusammenarbeit mit ${company.name} im Bereich ${company.category}.\n\nÜber eine kurze Rückmeldung zur zuständigen Ansprechperson freuen wir uns.\n\nMit freundlichen Grüßen`,
  );

  useEffect(() => {
    setRecipientEmail(existingDraft?.recipient_email ?? "");
    setSubject(existingDraft?.subject ?? `Anfrage zur Zusammenarbeit — ${company.name}`);
    setBody(
      existingDraft?.body ??
        `Guten Tag,\n\nwir prüfen aktuell eine mögliche Zusammenarbeit mit ${company.name} im Bereich ${company.category}.\n\nÜber eine kurze Rückmeldung zur zuständigen Ansprechperson freuen wir uns.\n\nMit freundlichen Grüßen`,
    );
  }, [company.id, company.name, company.category, existingDraft]);

  const saveMutation = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          ...(existingDraft ? { id: existingDraft.id } : {}),
          company_id: company.id,
          company_name: company.name,
          recipient_email: recipientEmail,
          subject,
          body,
        },
      }),
    onSuccess: () => {
      toast.success("Kontaktentwurf gespeichert.");
      qc.invalidateQueries({ queryKey: ["company-contact-drafts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!existingDraft) throw new Error("Kein gespeicherter Entwurf vorhanden.");
      return deleteFn({ data: { id: existingDraft.id } });
    },
    onSuccess: () => {
      toast.success("Kontaktentwurf gelöscht.");
      qc.invalidateQueries({ queryKey: ["company-contact-drafts"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleOpenMailClient = async () => {
    const href = buildMailtoHref({ recipient_email: recipientEmail, subject, body });
    if (existingDraft && isSignedIn) {
      try {
        await markOpenedFn({ data: { id: existingDraft.id } });
        qc.invalidateQueries({ queryKey: ["company-contact-drafts"] });
      } catch {
        // Öffnen im E-Mail-Programm bleibt unabhängig vom Zeitstempel möglich.
      }
    }
    window.location.href = href;
    toast.info("E-Mail-Programm wird geöffnet. Der Versand erfolgt erst dort manuell.");
  };

  return (
    <div className="titan-panel rounded-lg border border-primary/30 p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-widest text-primary">
            Persönlicher Kontaktentwurf
          </p>
          <h3 className="mt-1 font-mono text-sm font-semibold text-alloy">{company.name}</h3>
        </div>
        <Button type="button" size="icon" variant="ghost" onClick={onClose} aria-label="Schließen">
          <X className="h-4 w-4" />
        </Button>
      </div>

      {!isSignedIn ? (
        <div className="space-y-3 rounded-md border border-border bg-background/60 p-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Melde dich an, um persönliche Kontaktentwürfe dauerhaft zu speichern. Jeder Entwurf ist
            nur für dein eigenes Konto sichtbar.
          </p>
          <Button asChild size="sm" className="font-mono text-xs">
            <Link to="/auth">Zum Anmelden</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="draft-email" className="font-mono text-[11px]">
              Empfänger-E-Mail (manuell prüfen)
            </Label>
            <Input
              id="draft-email"
              type="email"
              value={recipientEmail}
              maxLength={200}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="z. B. kontakt@anbieter.de"
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="draft-subject" className="font-mono text-[11px]">
              Betreff
            </Label>
            <Input
              id="draft-subject"
              value={subject}
              maxLength={200}
              onChange={(e) => setSubject(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="draft-body" className="font-mono text-[11px]">
              Nachricht
            </Label>
            <Textarea
              id="draft-body"
              rows={5}
              maxLength={4000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="font-mono text-xs"
            />
          </div>

          <p className="rounded border border-border bg-background/60 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            Hinweis: Das Öffnen im E-Mail-Programm übernimmt nur deinen Entwurf. Es wird keine
            E-Mail automatisch versendet.
            {existingDraft?.last_opened_in_mail_client_at ? (
              <span className="mt-1 block font-mono text-[10px]">
                Zuletzt im E-Mail-Programm geöffnet:{" "}
                {new Date(existingDraft.last_opened_in_mail_client_at).toLocaleString("de-DE")}
              </span>
            ) : null}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
              className="gap-1.5 font-mono text-xs"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Entwurf speichern
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleOpenMailClient}
              className="gap-1.5 font-mono text-xs"
            >
              <Mail className="h-3.5 w-3.5" />
              Im E-Mail-Programm öffnen
              <ExternalLink className="h-3 w-3" />
            </Button>

            {existingDraft ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
                className="ml-auto gap-1.5 font-mono text-xs text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Löschen
              </Button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}