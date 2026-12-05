"use client";
import { useContext } from "react";
import { HouseholdContext } from "@/components/context/HouseholdProvider";

export function useHousehold() {
  const household = useContext(HouseholdContext);

  if (!household) {
    throw new Error("useHousehold doit être utilisé à l'intérieur d'un HouseholdProvider");
  }

  return household;
}