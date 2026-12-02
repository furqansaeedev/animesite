"use client";

import { useState } from "react";
import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";

export default function AdminChrome({
  children,
  admin,
  pendingReviews = 0,
  recentPending = [],
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-dvh">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        permissions={admin?.permissions ?? []}
      />
      <div className="flex min-h-dvh flex-col lg:pl-72">
        <AdminTopbar
          onOpenSidebar={() => setSidebarOpen(true)}
          admin={admin}
          pendingReviews={pendingReviews}
          recentPending={recentPending}
        />
        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
