import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TabBar } from "./TabBar";
import { VerifyEmailBanner } from "./VerifyEmailBanner";

/** Signed-in shell: sidebar on desktop, floating tab bar below `lg`. */
export default function AppLayout() {
  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col lg:p-4 lg:pl-0">
        <VerifyEmailBanner />
        <main className="flex-1 pb-28 lg:pb-6">
          {/* Keeps the navigation in place while a page's code loads. */}
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <TabBar />
    </div>
  );
}
