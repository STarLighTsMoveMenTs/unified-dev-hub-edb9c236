import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertCircle,
  Building2,
  Code2,
  ExternalLink,
  FileText,
  Globe,
  Handshake,
  Mail,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  COMPANY_CATEGORIES,
  IMPORT_SOURCES,
  IMPORTED_COMPANIES,
  type CompanyCategory,
  type ImportedCompany,
} from "@/data/imported-companies";
import { listContactDrafts, type ContactDraftRow } from "@/lib/contact-drafts.functions";
import { useSession } from "@/hooks/use-session";
import { PortalShell, SectionHeader } from "@/components/portal/portal-shell";
import { CompanyContactDrawer } from "@/components/portal/company-contact-drawer";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/unternehmen")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Unternehmensverzeichnis — Referenzen & Kontaktentwürfe" },
      {
        name: "description",
        content:
          "Durchsuchbares Unternehmensverzeichnis aus den hochgeladenen Dateien mit Herkunft, ehrlichem Prüfstatus, getrennten Linkbereichen und persönlichen Kontaktentwürfen.",
      },
      { property: "og:title", content: "Unternehmensverzeichnis — Referenzen & Kontaktentwürfe" },
      {
        property: "og:description",
        content:
          "Kategorisierte Unternehmensreferenzen mit Quellenangabe, getrennten Linkbereichen und persönlichen Kontaktentwürfen.",
      },
    ],
  }),
  component: CompaniesDirectoryPage,
});

function CompaniesDirectoryPage() {
  const { user } = useSession();
  const listDraftsFn = useServerFn(listContactDrafts);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CompanyCategory | null>(null);
  const [selectedCompany, setSelectedCompany] = useState<ImportedCompany | null>(null);

  const draftsQuery = useQuery({
    queryKey: ["company-contact-drafts", user?.id ?? "anon"],
    enabled: Boolean(user),
    queryFn: () => listDraftsFn(),
  });

  const draftsByCompanyId = useMemo(() => {
    const map = new Map<string, ContactDraftRow>();
    for (const draft of draftsQuery.data ?? []) {
      if (!map.has(draft.company_id)) map.set(draft.company_id, draft);
    }
    return map;
  }, [draftsQuery.data]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return IMPORTED_COMPANIES.filter((company) => {
      if (category && company.category !== category) return false;
      if (!needle) return true;
      return (
        company.name.toLowerCase().includes(needle) ||
        company.summary.toLowerCase().includes(needle) ||
        company.category.toLowerCase().includes(needle) ||
        company.tags.some((t) => t.toLowerCase().includes(needle)) ||
        company.sourceFiles.some((f) => f.toLowerCase().includes(needle))
      );
    });
  }, [query, category]);

  return (
    <PortalShell>
      <div className="mx-auto max-w-5xl space-y-10">
        <SectionHeader
          id="verzeichnis"
          eyebrow="Unternehmensverzeichnis"
          title="Importierte Unternehmensreferenzen"
          description="Alle Einträge stammen aus deinen hochgeladenen Textdateien, sind nach Bereichen geordnet und ehrlich als unverifiziert gekennzeichnet."
        />

        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              maxLength={80}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nach Unternehmen, Kategorie, Stichwort oder Quelldatei suchen …"
              className="pl-9 font-mono text-xs"
            />
          </div>

          <div id="kategorien" className="flex flex-wrap gap-1.5 scroll-mt-32">
            <FilterChip active={!category} onClick={() => setCategory(null)}>
              Alle ({IMPORTED_COMPANIES.length})
            </FilterChip>
            {COMPANY_CATEGORIES.map((c) => (
              <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>
                {c}
              </FilterChip>
            ))}
          </div>
        </div>

        {selectedCompany ? (
          <CompanyContactDrawer
            company={selectedCompany}
            existingDraft={draftsByCompanyId.get(selectedCompany.id) ?? null}
            isSignedIn={Boolean(user)}
            onClose={() => setSelectedCompany(null)}
          />
        ) : null}

        <div id="links" className="scroll-mt-32">
          {filtered.length === 0 ? (
            <p className="rounded-md border border-border bg-card p-6 text-center font-mono text-xs text-muted-foreground">
              Keine Unternehmen für diese Filter gefunden.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((company) => {
                const savedDraft = draftsByCompanyId.get(company.id) ?? null;
                const hasLinks = Boolean(
                  company.links.website ||
                    company.links.developer ||
                    company.links.partner ||
                    company.links.compliance,
                );
                return (
                  <article
                    key={company.id}
                    className="titan-panel flex flex-col justify-between gap-4 rounded-lg border border-border p-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="flex items-center gap-1.5 font-mono text-sm font-semibold text-alloy">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="truncate">{company.name}</span>
                          </h3>
                          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                            {company.category}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className="shrink-0 gap-1 border-warning/40 bg-warning/10 font-mono text-[10px] text-warning"
                        >
                          <AlertCircle className="h-3 w-3" />
                          Nicht verifiziert
                        </Badge>
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {company.summary}
                      </p>

                      <div className="rounded border border-border/80 bg-background/50 p-2.5 space-y-1">
                        <p className="font-mono text-[10px] text-muted-foreground">
                          Quelle: {company.sourceFiles.join(", ")}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {company.verificationEvidence}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          Getrennte Linkbereiche
                        </p>
                        {hasLinks ? (
                          <div className="flex flex-wrap gap-1.5">
                            {company.links.website ? (
                              <LinkPill href={company.links.website} icon={Globe} label="Website" />
                            ) : null}
                            {company.links.developer ? (
                              <LinkPill
                                href={company.links.developer}
                                icon={Code2}
                                label="Entwickler & Docs"
                              />
                            ) : null}
                            {company.links.partner ? (
                              <LinkPill
                                href={company.links.partner}
                                icon={Handshake}
                                label="Partner & Portal"
                              />
                            ) : null}
                            {company.links.compliance ? (
                              <LinkPill
                                href={company.links.compliance}
                                icon={ShieldAlert}
                                label="Compliance & Register"
                              />
                            ) : null}
                          </div>
                        ) : (
                          <p className="font-mono text-[11px] text-muted-foreground">
                            Keine URL in der Quelldatei enthalten.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {savedDraft ? "Persönlicher Entwurf gespeichert" : "Kein Entwurf"}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant={savedDraft ? "secondary" : "outline"}
                        onClick={() => setSelectedCompany(company)}
                        className="gap-1.5 font-mono text-xs"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {savedDraft ? "Entwurf bearbeiten" : "Kontaktentwurf"}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <section id="quellen" className="scroll-mt-32 space-y-3">
          <SectionHeader
            eyebrow="Herkunft"
            title="Ausgewertete Upload-Dateien"
            description="Übersicht aller sieben hochgeladenen Dateien inklusive leerer Dateien und reiner Beispielkonfigurationen."
          />
          <div className="grid gap-2.5 sm:grid-cols-2">
            {IMPORT_SOURCES.map((src) => (
              <div
                key={src.filename}
                className="rounded-md border border-border bg-card/80 p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="flex min-w-0 items-center gap-1.5 font-mono text-xs font-medium">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="truncate">{src.filename}</span>
                  </p>
                  <Badge variant="outline" className="shrink-0 font-mono text-[10px]">
                    {src.status === "imported"
                      ? "Übernommen"
                      : src.status === "empty"
                        ? "Leer"
                        : "Nur Beispiel"}
                  </Badge>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{src.note}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PortalShell>
  );
}

function LinkPill({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/60 px-2 py-1 font-mono text-[11px] text-foreground transition-colors hover:border-primary/50 hover:text-primary"
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{label}</span>
      <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
    </a>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors",
        active
          ? "border-primary bg-primary/15 text-primary"
          : "border-border text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}