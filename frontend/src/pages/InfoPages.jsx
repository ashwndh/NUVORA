import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Watch,
  Award,
  Mail,
  Phone,
  Clock,
  FileText,
  Lock,
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const PageWrapper = ({ subtitle, title, icon: Icon, children }) => (
  <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
    <Navbar />
    <main className="max-w-4xl mx-auto px-4 sm:px-8 py-12 flex-1 w-full">
      <div className="mb-8 pb-6 border-b border-[#30463B]/50">
        <div className="flex items-center gap-2 text-[#FFE9B0] text-[11px] uppercase tracking-[0.22em] mb-2">
          <Icon size={14} />
          <span>{subtitle}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wider">
          {title}
        </h1>
      </div>
      <div className="luxury-panel p-6 sm:p-8 space-y-6 text-xs sm:text-sm text-[#D0C5AF]/85 leading-relaxed">
        {children}
      </div>
    </main>
  </div>
);

export const Services = () => (
  <PageWrapper
    subtitle="Haute Horlogerie Care"
    title="Our Services"
    icon={Watch}
  >
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="p-5 rounded-sm bg-[#0B1713] border border-[#30463B]/50 space-y-2">
        <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-xs">
          <ShieldCheck size={16} /> Authenticity Certification
        </div>
        <p className="text-xs text-[#D0C5AF]/75">
          Every timepiece undergoes a multi-point horological inspection by
          master watchmakers and includes an official NUVORA certificate of
          authenticity.
        </p>
      </div>

      <div className="p-5 rounded-sm bg-[#0B1713] border border-[#30463B]/50 space-y-2">
        <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-xs">
          <Award size={16} /> Insured Armored Delivery
        </div>
        <p className="text-xs text-[#D0C5AF]/75">
          All shipments across India are fully insured in transit and delivered
          via signature-verified armored courier partners.
        </p>
      </div>

      <div className="p-5 rounded-sm bg-[#0B1713] border border-[#30463B]/50 space-y-2">
        <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-xs">
          <Clock size={16} /> Movement Servicing & Overhaul
        </div>
        <p className="text-xs text-[#D0C5AF]/75">
          Comprehensive mechanical movement cleaning, lubrication,
          water-resistance pressure testing, and precision regulation.
        </p>
      </div>

      <div className="p-5 rounded-sm bg-[#0B1713] border border-[#30463B]/50 space-y-2">
        <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-xs">
          <Watch size={16} /> 24-Hour Return Concierge
        </div>
        <p className="text-xs text-[#D0C5AF]/75">
          Unworn timepieces with intact seals and packaging are eligible for
          hassle-free return verification and instant wallet credit within 24
          hours of delivery.
        </p>
      </div>
    </div>
  </PageWrapper>
);

export const Terms = () => (
  <PageWrapper
    subtitle="Legal & Guidelines"
    title="Terms & Conditions"
    icon={FileText}
  >
    <section className="space-y-2">
      <h2 className="text-sm font-heading text-[#FFE9B0] uppercase tracking-wider">
        1. Orders & Pricing
      </h2>
      <p>
        All prices listed on NUVORA are in Indian Rupees (INR) and subject to
        applicable GST. Orders are confirmed upon successful payment or COD
        verification.
      </p>
    </section>
    <section className="space-y-2">
      <h2 className="text-sm font-heading text-[#FFE9B0] uppercase tracking-wider">
        2. Cancellations & Refunds
      </h2>
      <p>
        Active orders may be cancelled prior to shipment. Prepaid orders
        (Razorpay or NUVORA Wallet) are refunded directly to your NUVORA Wallet
        upon cancellation or approved return.
      </p>
    </section>
    <section className="space-y-2">
      <h2 className="text-sm font-heading text-[#FFE9B0] uppercase tracking-wider">
        3. Returns
      </h2>
      <p>
        Return requests must be submitted within 24 hours of delivery. Items
        must remain unworn, undamaged, and accompanied by original box, tags,
        and warranty cards.
      </p>
    </section>
    <section className="space-y-2">
      <h2 className="text-sm font-heading text-[#FFE9B0] uppercase tracking-wider">
        4. Referral Program
      </h2>
      <p>
        Referral rewards are credited to both referrer and invitee wallets only
        after the invitee's first order is delivered and clears the 24-hour
        return window.
      </p>
    </section>
  </PageWrapper>
);

export const PrivacyPolicy = () => (
  <PageWrapper subtitle="Data & Security" title="Privacy Policy" icon={Lock}>
    <section className="space-y-2">
      <h2 className="text-sm font-heading text-[#FFE9B0] uppercase tracking-wider">
        1. Information We Collect
      </h2>
      <p>
        We collect your name, email address, Indian mobile number, and shipping
        addresses solely to process orders, verify your account via OTP, and
        deliver insured shipments.
      </p>
    </section>
    <section className="space-y-2">
      <h2 className="text-sm font-heading text-[#FFE9B0] uppercase tracking-wider">
        2. Payment Security
      </h2>
      <p>
        Online transactions are processed securely through Razorpay using
        industry-standard encryption. NUVORA does not store your card or UPI
        credentials on our servers.
      </p>
    </section>
    <section className="space-y-2">
      <h2 className="text-sm font-heading text-[#FFE9B0] uppercase tracking-wider">
        3. Data Protection
      </h2>
      <p>
        Your personal data is never sold or shared with third-party marketers.
        Account access is protected with hashed passwords and HTTP-only
        authentication tokens.
      </p>
    </section>
  </PageWrapper>
);

export const ContactUs = () => {
  const [contact, setContact] = useState({
    supportEmail: "concierge@nuvora.com",
    contactPhone: "+91 98765 43210",
  });

  useEffect(() => {
    api
      .get("/settings/public")
      .then((res) => {
        if (res.data?.success && res.data.settings) {
          setContact({
            supportEmail:
              res.data.settings.supportEmail || "concierge@nuvora.com",
            contactPhone: res.data.settings.contactPhone || "+91 98765 43210",
          });
        }
      })
      .catch(() => {});
  }, []);

  return (
    <PageWrapper subtitle="Client Concierge" title="Contact Us" icon={Mail}>
      <p>
        Need assistance with an acquisition, order tracking, or timepiece
        servicing? Reach out to our dedicated concierge team.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div className="p-5 rounded-sm bg-[#0B1713] border border-[#30463B]/50 space-y-1.5">
          <span className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60 flex items-center gap-1.5">
            <Mail size={12} className="text-[#FFE9B0]" /> Concierge Email
          </span>
          <a
            href={`mailto:${contact.supportEmail}`}
            className="text-sm font-medium text-[#FFE9B0] hover:underline block"
          >
            {contact.supportEmail}
          </a>
        </div>
        <div className="p-5 rounded-sm bg-[#0B1713] border border-[#30463B]/50 space-y-1.5">
          <span className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60 flex items-center gap-1.5">
            <Phone size={12} className="text-[#FFE9B0]" /> Telephone
          </span>
          <p className="text-sm font-medium text-[#E5E2E1]">
            {contact.contactPhone}
          </p>
        </div>
      </div>
    </PageWrapper>
  );
};
