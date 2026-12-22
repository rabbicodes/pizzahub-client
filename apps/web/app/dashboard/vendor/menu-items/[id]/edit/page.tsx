"use client";

import { use } from "react";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { MenuItemForm } from "@/components/vendor/MenuItemForm";

export default function EditMenuItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RoleGate allowed={["vendor"]}>
      {() => <MenuItemForm mode="edit" itemId={id} />}
    </RoleGate>
  );
}
