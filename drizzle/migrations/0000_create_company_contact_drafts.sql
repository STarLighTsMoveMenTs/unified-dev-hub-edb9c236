CREATE TABLE public.company_contact_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  company_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  recipient_email TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  last_opened_in_mail_client_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_company_contact_drafts_user_id ON public.company_contact_drafts (user_id);
CREATE INDEX idx_company_contact_drafts_company_id ON public.company_contact_drafts (company_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_contact_drafts TO authenticated;
GRANT ALL ON public.company_contact_drafts TO service_role;

ALTER TABLE public.company_contact_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own contact drafts"
ON public.company_contact_drafts
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own contact drafts"
ON public.company_contact_drafts
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own contact drafts"
ON public.company_contact_drafts
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own contact drafts"
ON public.company_contact_drafts
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);