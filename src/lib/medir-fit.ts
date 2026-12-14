"use client";
import { useEffect } from "react";
import { measure, type BodyProfile } from "./body-measure";
import { registrarUso } from "./uso";

// Meranno Fit usage: opened; filled height and weight (a size was shown); completed the five measurements.
// `origem` says where it was used (pagina = /meu-fit, menu = side menu, produto = panel from a product page).
export function useMedirFit(profile: BodyProfile, origem: "pagina" | "menu" | "produto") {
  const base = measure(profile, "altura") !== null && measure(profile, "peso") !== null;
  const completo = base && (["busto", "cintura", "quadril"] as const).every((f) => measure(profile, f) !== null);
  useEffect(() => { registrarUso("fit", "abriu", origem); }, [origem]);
  useEffect(() => { if (base) registrarUso("fit", "preencheu", origem); }, [base, origem]);
  useEffect(() => { if (completo) registrarUso("fit", "completou", origem); }, [completo, origem]);
}
