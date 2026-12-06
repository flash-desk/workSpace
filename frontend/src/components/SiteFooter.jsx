import { Link } from "react-router-dom";
import Logo from "./Logo";

const NEIGHBORHOODS = ["Stanley Waterfront", "Smouha Central", "Kafr Abdo", "Raml Station"];

const VARIANTS = {
  guest: {
    blurb: "Architectural, quiet, and hyper-connected work sanctuaries across Alexandria, Egypt.",
    col: { title: "Workspaces", items: ["Dedicated Desks", "Private Suites", "Conference Rooms", "Day Passes & Bundles"] },
    contact: {
      title: "Concierge & Support",
      text: "Front-desk verified access with 10 Gbps fiber across all Alexandria hosts.",
      email: "concierge@workspace-alexandria.com",
    },
    legal: ["Privacy Policy", "Terms of License", "Building House Rules"],
  },
  partner: {
    blurb: "Architectural coworking operations and partner infrastructure across Alexandria, Egypt.",
    col: {
      title: "Partner Portal",
      items: [
        { label: "Owner Hub", to: "/owner/hub" },
        { label: "Add Workspace", to: "/get-started?type=owner" },
        { label: "Partner Plans", to: "/owner/setup/plan" },
        { label: "Partner Guides", to: "/partners" },
      ],
    },
    contact: {
      title: "Partner Support",
      text: "Dedicated onboarding and payout support for verified Alexandria hosts.",
      email: "partners@workspace-alexandria.com",
    },
    legal: ["Privacy Policy", "Partner Agreement", "Payout Terms"],
  },
};

export default function SiteFooter({ variant = "guest" }) {
  const v = VARIANTS[variant];
  const year = new Date().getFullYear();
  return (
    <footer className="fs-footer">
      <div className="fs-container">
        <div className="fs-footer-grid">
          <div>
            <Logo height={30} />
            <p className="fs-footer-blurb">{v.blurb}</p>
          </div>
          <div>
            <h4>{v.col.title}</h4>
            <ul>
              {v.col.items.map((it) =>
                typeof it === "string" ? <li key={it}>{it}</li> : <li key={it.label}><Link to={it.to}>{it.label}</Link></li>
              )}
            </ul>
          </div>
          <div>
            <h4>Neighborhoods</h4>
            <ul>{NEIGHBORHOODS.map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
          <div>
            <h4>{v.contact.title}</h4>
            <p>{v.contact.text}</p>
            <p className="mb-0">{v.contact.email}<br />+20 3 420 8840</p>
          </div>
        </div>
        <div className="fs-footer-bottom">
          <span>© {year} WorkSpace Alexandria LLC. All rights reserved. Clean architectural coworking infrastructure.</span>
          <span className="d-flex gap-3 flex-wrap">{v.legal.map((l) => <span key={l}>{l}</span>)}</span>
        </div>
      </div>
    </footer>
  );
}
