import { createFileRoute } from "@tanstack/react-router";
import { ProductGuide } from "../components/ProductGuide";
import { pageHead } from "../lib/seo";
export const Route = createFileRoute("/how-it-works")({head:()=>pageHead("how"),component:()=> <ProductGuide/>});
