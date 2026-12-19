"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** A link that marks itself as current when the visitor is on its page */
export function NavLink({ href, className, ...props }: React.ComponentProps<typeof Link> & { href: string }) {
    const isCurrent = usePathname() === href;
    return (
        <Link
            aria-current={isCurrent ? "page" : undefined}
            className={cn(className, isCurrent && "font-semibold text-green-800")}
            href={href}
            {...props}
        />
    );
}
