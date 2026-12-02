import { COPY } from '@/content/copy';

export function SkipLinks() {
  return (
    <div className="skip-links">
      <a href="#main">{COPY.skip.content}</a>
      <a href="#make-time-yours">{COPY.skip.configurator}</a>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <p>{COPY.footer.credit}</p>
      <p>{COPY.footer.rights}</p>
    </footer>
  );
}
