"use client";

import { createContext, useContext } from "react";
import type { ApiUser } from "@/lib/types";

type DashboardUserContextValue = {
  user: ApiUser | null;
  loading: boolean;
};

const DashboardUserContext = createContext<DashboardUserContextValue>({
  user: null,
  loading: true,
});

export function DashboardUserProvider({
  user,
  loading,
  children,
}: DashboardUserContextValue & { children: React.ReactNode }) {
  return (
    <DashboardUserContext.Provider value={{ user, loading }}>
      {children}
    </DashboardUserContext.Provider>
  );
}

export function useDashboardUser() {
  return useContext(DashboardUserContext);
}
