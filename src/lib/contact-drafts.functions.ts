import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ContactDraftRow = {
  id: string;
  user_id: string;
  company_id: string;
  company_name: string;
  recipient_email: string;
  subject: string;
  body: string;
  last_opened_in_mail_client_at: string | null;
  created_at: string;
  updated_at: string;
};

const saveDraftSchema = z.object({
  id: z.string().uuid().optional(),
  company_id: z.string().trim().min(1).max(80),
  company_name: z.string().trim().min(1).max(160),
  recipient_email: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: "Bitte eine gültige E-Mail-Adresse eingeben oder das Feld leer lassen.",
    }),
  subject: z.string().trim().min(1, "Bitte einen Betreff angeben.").max(200),
  body: z.string().trim().min(1, "Bitte einen Nachrichtentext angeben.").max(4000),
});

const idSchema = z.object({ id: z.string().uuid() });

export function buildMailtoHref(draft: {
  recipient_email: string;
  subject: string;
  body: string;
}): string {
  const params = new URLSearchParams();
  if (draft.subject.trim()) params.set("subject", draft.subject.trim());
  if (draft.body.trim()) params.set("body", draft.body.trim());
  const query = params.toString();
  const recipient = encodeURIComponent(draft.recipient_email.trim());
  return `mailto:${recipient}${query ? `?${query}` : ""}`;
}

export const listContactDrafts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ContactDraftRow[]> => {
    const { data, error } = await (context.supabase as unknown as {
      from: (table: string) => {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            order: (col: string, opts: { ascending: boolean }) => Promise<{
              data: ContactDraftRow[] | null;
              error: { message: string } | null;
            }>;
          };
        };
      };
    })
      .from("company_contact_drafts")
      .select("*")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false });

    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const saveContactDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => saveDraftSchema.parse(input))
  .handler(async ({ data, context }): Promise<ContactDraftRow> => {
    const client = context.supabase as unknown as {
      from: (table: string) => {
        insert: (row: Record<string, unknown>) => {
          select: (cols: string) => {
            single: () => Promise<{ data: ContactDraftRow | null; error: { message: string } | null }>;
          };
        };
        update: (row: Record<string, unknown>) => {
          eq: (col: string, val: string) => {
            eq: (col2: string, val2: string) => {
              select: (cols: string) => {
                single: () => Promise<{ data: ContactDraftRow | null; error: { message: string } | null }>;
              };
            };
          };
        };
      };
    };

    if (data.id) {
      const { data: row, error } = await client
        .from("company_contact_drafts")
        .update({
          recipient_email: data.recipient_email,
          subject: data.subject,
          body: data.body,
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.id)
        .eq("user_id", context.userId)
        .select("*")
        .single();
      if (error || !row) throw new Error(error?.message ?? "Entwurf konnte nicht aktualisiert werden.");
      return row;
    }

    const { data: row, error } = await client
      .from("company_contact_drafts")
      .insert({
        user_id: context.userId,
        company_id: data.company_id,
        company_name: data.company_name,
        recipient_email: data.recipient_email,
        subject: data.subject,
        body: data.body,
      })
      .select("*")
      .single();
    if (error || !row) throw new Error(error?.message ?? "Entwurf konnte nicht gespeichert werden.");
    return row;
  });

export const markDraftOpenedInMailClient = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<ContactDraftRow> => {
    const client = context.supabase as unknown as {
      from: (table: string) => {
        update: (row: Record<string, unknown>) => {
          eq: (col: string, val: string) => {
            eq: (col2: string, val2: string) => {
              select: (cols: string) => {
                single: () => Promise<{ data: ContactDraftRow | null; error: { message: string } | null }>;
              };
            };
          };
        };
      };
    };

    const { data: row, error } = await client
      .from("company_contact_drafts")
      .update({ last_opened_in_mail_client_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .select("*")
      .single();
    if (error || !row) throw new Error(error?.message ?? "Zeitstempel konnte nicht gespeichert werden.");
    return row;
  });

export const deleteContactDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }) => {
    const client = context.supabase as unknown as {
      from: (table: string) => {
        delete: () => {
          eq: (col: string, val: string) => {
            eq: (col2: string, val2: string) => Promise<{ error: { message: string } | null }>;
          };
        };
      };
    };

    const { error } = await client
      .from("company_contact_drafts")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });