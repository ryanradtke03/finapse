import { PublicHero } from "../components/public/PublicHero";
import { PublicLayout } from "../components/public/PublicLayout";
import { buttonStyles } from "../components/ui/buttonStyles";

const CHANNELS = [
  {
    title: "General questions",
    description: "Ideas, feedback, or a hello.",
    email: "hello@finapse.com",
  },
  {
    title: "Help with your account",
    description: "Trouble signing in or syncing.",
    email: "support@finapse.com",
  },
];

export default function Contact() {
  return (
    <PublicLayout
      hero={
        <PublicHero
          headline="Get in touch"
          description="Questions, feedback, or just want to say hi? We'd love to hear from you."
        />
      }
    >
      <title>Contact | Finapse</title>
      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        {CHANNELS.map(({ title, description, email }) => (
          <section
            key={email}
            className="flex flex-col items-center gap-3 rounded-panel bg-panel px-5 py-10 text-center md:rounded-panel-lg md:py-18"
          >
            <h2 className="font-heading text-2xl lg:text-3xl">{title}</h2>
            <p className="leading-relaxed text-muted">{description}</p>
            <a
              href={`mailto:${email}`}
              className={`mt-3 text-accent! ${buttonStyles("secondary")}`}
            >
              {email}
            </a>
          </section>
        ))}
      </div>
    </PublicLayout>
  );
}
