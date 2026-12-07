import { profile } from '../../data/profile';
import { contact } from '../../data/contact';
import { CONTACT_ICONS } from '../ui/icons';
import { IconButton } from '@astryxdesign/core/IconButton';

const Footer = () => {
  return (
    <footer className="bg-night py-8 text-chalk">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
        <span className="text-base font-medium">{profile.name}</span>

        <div className="flex items-center gap-1">
          {contact
            .filter((c) => c.link && c.label !== 'Location')
            .map((c) => {
              const Icon = CONTACT_ICONS[c.label];
              return (
                <IconButton
                  key={c.label}
                  href={c.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  label={c.label}
                  icon={<Icon size={16} strokeWidth={1.5} />}
                  variant="ghost"
                  className="text-chalk-3 hover:bg-night-raised hover:text-chalk"
                />
              );
            })}
        </div>

        <span className="font-mono text-xs tabular-nums text-chalk-3">
          © {new Date().getFullYear()} {profile.name}
        </span>
      </div>
    </footer>
  );
};

export default Footer;
