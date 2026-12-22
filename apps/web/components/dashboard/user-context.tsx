
"use client";

import { createContext, useContext } from "react";
import type { ApiUser } from "@/lib/types";

type DashboardUserContextValue = {
  user: ApiUser | null;
  loading: boolean;
  refreshUser: () => Promise<ApiUser>;
};

const DashboardUserContext =
  createContext<DashboardUserContextValue | null>(null);

export function DashboardUserProvider({
  user,
  loading,
  refreshUser,
  children,
}: DashboardUserContextValue & {
  children: React.ReactNode;
}) {
  return (
    <DashboardUserContext.Provider
      value={{ user, loading, refreshUser }}
    >
      {children}
    </DashboardUserContext.Provider>
  );
}

export function useDashboardUser() {
  const context = useContext(DashboardUserContext);

  if (!context) {
    throw new Error(
      "useDashboardUser must be used inside DashboardUserProvider"
    );
  }

  return context;
}
