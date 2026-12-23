"use client";
import { createContext, useContext } from "react";
import type { Custom } from "@/lib/spec";

// The product card layout made for this storefront, for wherever cards are drawn.
const Card = createContext<{ id: string; base: string; layout: Custom } | null>(null);
export const MineProvider = Card.Provider;
// a section with its own choice of card keeps that choice
export const useMyCard = (variant: string) => { const c = useContext(Card); return c?.base === variant ? c : null; };
