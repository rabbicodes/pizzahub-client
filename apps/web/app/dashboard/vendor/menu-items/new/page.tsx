"use client";

import { RoleGate } from "@/components/dashboard/RoleGate";
import { MenuItemForm } from "@/components/vendor/MenuItemForm";

export default function AddMenuItemPage() {
  return (
    <RoleGate allowed={["vendor"]}>
      {() => <MenuItemForm mode="create" />}
    </RoleGate>
  );
}
