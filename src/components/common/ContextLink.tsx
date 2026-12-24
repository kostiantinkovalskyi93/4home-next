"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ComponentProps } from "react";

type Props = ComponentProps<typeof Link>;

function PortfolioLink(props: Props) {
  const category = useSearchParams().get("category");
  const suffix =
    category &&
    ["hinged", "sliding", "kitchens", "furniture"].includes(category)
      ? "&category=" + category
      : "";
  return (
    <Link
      {...props}
      href={"/contacts?from=portfolio" + suffix + "#lead-form"}
    />
  );
}

export function ContextLink(props: Props) {
  const path = usePathname();
  if (props.href !== "/contacts#lead-form" && props.href !== "/contacts")
    return <Link {...props} />;
  if (path === "/contacts") return <Link {...props} href="#lead-form" />;
  if (path === "/portfolio")
    return (
      <Suspense
        fallback={<Link {...props} href="/contacts?from=portfolio#lead-form" />}
      >
        <PortfolioLink {...props} />
      </Suspense>
    );
  if (path.startsWith("/admin")) return <Link {...props} />;
  const from = path === "/" ? "home" : path.slice(1);
  return (
    <Link
      {...props}
      prefetch={false}
      href={"/contacts?from=" + encodeURIComponent(from) + "#lead-form"}
    />
  );
}
