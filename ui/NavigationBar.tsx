import {HamburgerMenu} from "./HamburgerMenu";
import Link from "next/link";
import Image from "next/image";
import {ExternalLinkIcon} from "./ExternalLinkIcon";
import {NavLink} from "./NavLink";

const navLinks = [
    { href: "/", label: "Home" },
    { href: "/about-me", label: "About Me" },
    { href: "/gallery", label: "Gallery" },
    { href: "https://vann-recollections.vercel.app/", label: "Blog", external: true },
    // { href: "/projects", label: "Projects" },
    { href: "mailto:vannaroth.ngoc@outlook.com", label: "Contact Me" },
];

export default function NavigationBar(){
    return(
        <div className="navbar-container m-4 border-b border-zinc-200 pb-4">
            <nav className="flex gap-4 justify-between items-center relative">
                <div>
                    <Link href="/" className="flex items-center gap-2 text-xl logo">
                        <Image src="/logo-mark.png" alt="" width={28} height={28} priority />
                        Vannaroth Ngoc
                    </Link>
                </div>
                <HamburgerMenu navLinks={navLinks} />
                <div className="hidden md:flex md:items-center">
                    {navLinks.map((link) => (
                        <NavLink
                            key={link.href}
                            className="hover:underline mx-2 inline-flex items-center gap-1"
                            href={link.href}
                            {...(link.external && {target: "_blank", rel: "noopener noreferrer"})}
                        >
                            {link.label}
                            {link.external && <ExternalLinkIcon />}
                        </NavLink>
                    ))}
                    <Link className="btn-primary ml-2" rel="noopener noreferrer" aria-label="Download résumé (opens in a new tab)" target="_blank" href="/resume.pdf">Resume</Link>
                </div>
            </nav>
        </div>
    )
}
