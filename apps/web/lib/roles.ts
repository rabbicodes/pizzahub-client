import type { Role } from "./types";

export function dashboardPathForRole(role: Role | string | undefined | null): string {
  switch (role) {
    case "vendor":
      return "/dashboard/vendor";
    case "admin":
      return "/dashboard/admin";
    case "customer":
    default:
      return "/dashboard/customer";
  }
}

export function roleLabel(role: string | undefined | null): string {
  switch (role) {
    case "vendor":
      return "Vendor";
    case "admin":
      return "Admin";
    default:
      return "Customer";
  }
}
