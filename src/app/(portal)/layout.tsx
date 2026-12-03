import { Suspense } from "react";
import { SiteHeaderNav, SiteHeaderShell } from "@/components/site-header";

export default function PortalLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeaderShell>
        <Suspense fallback={<div className="flex-1" />}>
          <SiteHeaderNav />
        </Suspense>
      </SiteHeaderShell>
      <div className="flex flex-1 flex-col">{children}</div>
      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        Requests and approvals only. Access is set up in the operations system.
      </footer>
    </>
  );
}
