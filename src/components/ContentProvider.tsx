"use client";
import { createContext, useContext } from "react";
import type { ContentData } from "../data/content";
const Context = createContext<ContentData | null>(null);
export const ContentProvider = Context.Provider;
export function useContent() {
  const value = useContext(Context);
  if (!value) throw Error("Missing portfolio data");
  return value;
}
