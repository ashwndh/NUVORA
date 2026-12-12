import { Link, useLocation } from "react-router-dom";

const HIDDEN_PATHS = ["/login", "/register", "/verify-otp", "/forgot-password"];

const FOOTER_LINKS = [
  { label: "SHOP", to: "/shop" },
  { label: "SERVICES", to: "/services" },
  { label: "TERMS & CONDITIONS", to: "/terms" },
  { label: "PRIVACY POLICY", to: "/privacy-policy" },
  { label: "CONTACT US", to: "/contact" },
];

const Footer = () => {
  const { pathname } = useLocation();

  if (pathname.startsWith("/admin") || HIDDEN_PATHS.includes(pathname)) {
    return null;
  }

  // Home Page: White/Light Luxury Footer (Original home-footer style)
  if (pathname === "/") {
    return (
      <footer className="home-footer">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8 pb-10 border-b border-gray-400/60">
          <div className="space-y-2 max-w-sm">
            <h4 className="text-xl font-serif font-bold tracking-[0.2em] text-[#111]">
              NUVORA
            </h4>
            <p className="text-xs text-gray-700 leading-relaxed font-light">
              Curators of fine horology. Delivering exceptional timepieces for
              discerning collectors.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 sm:gap-8 text-xs font-semibold tracking-wider text-gray-800 uppercase">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="hover:text-black transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 text-center text-xs text-gray-600">
          © 2026 NUVORA. All rights reserved.
        </div>
      </footer>
    );
  }

  // All Other Pages: Dark Emerald & Gold Footer
  return (
    <footer className="bg-[#08110E] border-t border-[#30463B]/50 text-[#D0C5AF] mt-auto">
      <div className="max-w-7xl mx-auto px-6 sm:px-10 py-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 pb-8 border-b border-[#30463B]/40">
          <div className="space-y-2 max-w-sm">
            <h4 className="text-xl font-heading font-semibold tracking-[0.25em] text-[#FFE9B0]">
              NUVORA
            </h4>
            <p className="text-xs text-[#D0C5AF]/70 leading-relaxed">
              Curators of fine horology. Delivering exceptional timepieces for
              discerning collectors.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 sm:gap-8 text-[11px] font-semibold tracking-widest uppercase">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="hover:text-[#FFE9B0] transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="pt-6 text-center text-[11px] text-[#D0C5AF]/50 tracking-wider">
          © 2026 NUVORA HAUTE HORLOGERIE. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
