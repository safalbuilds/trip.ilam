import { useState } from "react";
import type { FormEvent } from "react";
import toast from "react-hot-toast";
import { FiMail, FiPhone, FiMapPin, FiSend } from "react-icons/fi";

const CONTACT_DETAILS = [
  {
    icon: FiMapPin,
    label: "Visit us",
    value: "Ilam -10, Godak, Ilam, Nepal",
  },
  {
    icon: FiMail,
    label: "Email",
    value: "namaste@tripilam.com",
    href: "mailto:namaste@tripilam.com",
  },
  {
    icon: FiPhone,
    label: "Call",
    value: "+977 981-0000000",
    href: "tel:+9779810000000",
  },
];

export const Contact = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    toast.success("Message sent — we'll get back to you soon.");
    setName("");
    setEmail("");
    setMessage("");
  };

  return (
    <section id="contact" className="bg-deep px-[6vw] py-16">
      <div className="mx-auto grid w-full max-w-275 gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <div className="flex items-center gap-4 text-xs uppercase tracking-[0.25em] text-pine">
            <span className="h-px w-10 bg-pine" />
            Get in touch
          </div>
          <h2 className="mt-3 max-w-150 font-display text-2xl leading-tight text-cream md:text-3xl">
            Where are we heading to ?
          </h2>
          <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-cream/70">
            Ask about packages, trips, homestays or becoming a verified local guide.
            We usually reply within a day.
          </p>

          <ul className="mt-8 space-y-4">
            {CONTACT_DETAILS.map((item) => (
              <li key={item.label} className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-md border border-pine/30 text-pine">
                  <item.icon className="size-4" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-wide text-cream/50">{item.label}</p>
                  {item.href ? (
                    <a href={item.href} className="mt-1 block text-cream transition-colors hover:text-pine">
                      {item.value}
                    </a>
                  ) : (
                    <p className="mt-1 text-cream">{item.value}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <form
          onSubmit={submit}
          className="flex flex-col gap-3 rounded-2xl border border-cream/10 bg-cream/5 p-6 backdrop-blur-sm"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm text-cream/80">
              Your name
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                className="rounded-lg border border-cream/15 bg-deep px-4 py-3 text-cream outline-0 placeholder:text-cream/30 focus:border-pine/70"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-cream/80">
              Email
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@mail.com"
                className="rounded-lg border border-cream/15 bg-deep px-4 py-3 text-cream outline-0 placeholder:text-cream/30 focus:border-pine/70"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-sm text-cream/80">
            Message
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us about the trip you have in mind..."
              className="resize-none rounded-lg border border-cream/15 bg-deep px-4 py-3 text-cream outline-0 placeholder:text-cream/30 focus:border-pine/70"
            />
          </label>

          <button
            type="submit"
            className="mt-1 inline-flex items-center justify-center gap-2 self-start rounded-md bg-moss px-6 py-2.5 font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:brightness-90"
          >
            <FiSend className="size-4" /> Send message
          </button>
        </form>
      </div>
    </section>
  );
};