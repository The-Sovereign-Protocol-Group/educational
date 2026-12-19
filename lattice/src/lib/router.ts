import { useEffect, useState } from "react";

export interface Route {
  path: string[];
  query: URLSearchParams;
  raw: string;
}

function parse(): Route {
  const h = location.hash.replace(/^#/, "") || "/map";
  const [p, q = ""] = h.split("?");
  return { path: p.split("/").filter(Boolean), query: new URLSearchParams(q), raw: h };
}

export function useRoute(): Route {
  const [r, setR] = useState<Route>(parse);
  useEffect(() => {
    const f = () => setR(parse());
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return r;
}

export const navigate = (to: string) => {
  location.hash = to;
};
export const href = (to: string) => "#" + to;
