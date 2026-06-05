import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { IconButton } from '../components/ui/IconButton';
import { Toggle } from '../components/ui/Toggle';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Modal } from '../components/ui/Modal';
import { useSettingsStore } from '../store/useSettingsStore';
import { useProjectsStore } from '../store/useProjectsStore';
import { getRepository } from '../store/repository';
import { formatBytes, relativeTime } from '../lib/format';
import { usedFraction } from '../lib/storage-quota';
import { MAX_FPS, MIN_FPS } from '../lib/timing';
import type { ThemePreference } from '../types';

const APP_VERSION = 'v1.0.0';
const GITHUB_URL = 'https://github.com/ollieparsley/stoppy-motionator';

/** Global defaults and housekeeping (PRD §3, screen §12). */
export function Settings() {
  const navigate = useNavigate();
  const { settings, setDefaultFps, setDefaultGrid, setTheme } =
    useSettingsStore();
  const { projects, storage, clearAll } = useProjectsStore();
  const [sizes, setSizes] = useState<Record<string, number>>({});
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const repo = getRepository();
      const entries = await Promise.all(
        projects.map(
          async (p) => [p.id, await repo.projectBytes(p.id)] as const,
        ),
      );
      if (active) setSizes(Object.fromEntries(entries));
    })();
    return () => {
      active = false;
    };
  }, [projects]);

  const sortedProjects = [...projects].sort(
    (a, b) => (sizes[b.id] ?? 0) - (sizes[a.id] ?? 0),
  );

  return (
    <div className="flex h-full flex-col bg-surface">
      <header className="flex h-14 items-center gap-2 px-4">
        <IconButton
          icon="arrow_back"
          label="Back"
          onClick={() => navigate('/')}
        />
        <h1 className="text-lg font-bold">Settings</h1>
      </header>

      <main className="flex-1 space-y-8 overflow-y-auto px-4 pb-10 pt-2">
        <Section title="Defaults">
          <Row>
            <div>
              <p className="font-semibold">Default speed</p>
              <p className="text-sm text-on-surface-muted">Frames per second</p>
            </div>
            <div className="flex items-center gap-3">
              <IconButton
                icon="remove"
                label="Decrease default speed"
                onClick={() => setDefaultFps(settings.defaultFps - 1)}
                disabled={settings.defaultFps <= MIN_FPS}
              />
              <span className="w-8 text-center text-lg font-bold tabular-nums">
                {settings.defaultFps}
              </span>
              <IconButton
                icon="add"
                label="Increase default speed"
                onClick={() => setDefaultFps(settings.defaultFps + 1)}
                disabled={settings.defaultFps >= MAX_FPS}
              />
            </div>
          </Row>
          <Divider />
          <Row>
            <div className="flex items-center gap-3">
              <Icon name="grid_on" className="text-on-surface-muted" />
              <div>
                <p className="font-semibold">Grid overlay</p>
                <p className="text-sm text-on-surface-muted">
                  Show rule of thirds in Studio
                </p>
              </div>
            </div>
            <Toggle
              label="Grid overlay default"
              checked={settings.defaultGridEnabled}
              onChange={setDefaultGrid}
            />
          </Row>
        </Section>

        <Section title="Appearance">
          <Row>
            <p className="font-semibold">Theme</p>
            <SegmentedControl<ThemePreference>
              ariaLabel="Theme"
              value={settings.theme}
              onChange={setTheme}
              segments={[
                { value: 'light', label: 'Light', icon: 'light_mode' },
                { value: 'dark', label: 'Dark', icon: 'dark_mode' },
                { value: 'system', label: 'System', icon: 'smartphone' },
              ]}
            />
          </Row>
        </Section>

        <Section title="Storage">
          <div className="rounded-2xl bg-surface-container p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="sd_storage" className="text-on-surface-muted" />
                <p className="font-semibold">Local storage</p>
              </div>
              <p className="text-sm text-on-surface-muted">
                {formatBytes(storage.usedBytes)}
                {storage.quotaBytes > 0 &&
                  ` / ${formatBytes(storage.quotaBytes)}`}
              </p>
            </div>
            <ProgressBar value={usedFraction(storage)} label="Storage used" />

            {sortedProjects.length > 0 && (
              <ul className="mt-4 space-y-2">
                {sortedProjects.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        name="movie"
                        className="text-base text-on-surface-muted"
                      />
                      <div>
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-xs text-on-surface-muted">
                          Edited {relativeTime(p.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <span className="tabular-nums text-on-surface-muted">
                      {formatBytes(sizes[p.id] ?? 0)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <Button
              variant="danger"
              fullWidth
              className="mt-4"
              onClick={() => setConfirmClear(true)}
            >
              <Icon name="delete" /> Clear all data
            </Button>
          </div>
        </Section>

        <Section title="About">
          <div className="rounded-2xl bg-surface-container">
            <Row>
              <div className="flex items-center gap-3">
                <Icon name="info" className="text-on-surface-muted" />
                <p className="font-semibold">Version</p>
              </div>
              <span className="text-sm text-on-surface-muted">
                {APP_VERSION}
              </span>
            </Row>
            <Divider />
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between px-4 py-3 hover:bg-surface-variant"
            >
              <div className="flex items-center gap-3">
                <Icon name="code" className="text-on-surface-muted" />
                <p className="font-semibold">View on GitHub</p>
              </div>
              <Icon name="open_in_new" className="text-on-surface-muted" />
            </a>
            <Divider />
            <Row>
              <div className="flex items-center gap-3">
                <Icon name="cloud_done" className="text-green-500" />
                <p className="font-semibold">Offline ready</p>
              </div>
              <span
                className="h-2.5 w-2.5 rounded-full bg-green-500"
                aria-label="Service worker active"
              />
            </Row>
          </div>
        </Section>
      </main>

      <Modal open={confirmClear} title="Delete all data">
        <h2 className="mb-2 text-xl font-bold">Delete everything?</h2>
        <p className="mb-6 text-sm text-on-surface-muted">
          Delete all projects and frames? This cannot be undone.
        </p>
        <div className="flex flex-col gap-2">
          <Button
            variant="danger"
            fullWidth
            onClick={async () => {
              await clearAll();
              setConfirmClear(false);
            }}
          >
            Delete all
          </Button>
          <Button
            variant="ghost"
            fullWidth
            onClick={() => setConfirmClear(false)}
          >
            Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 px-1 text-sm font-bold uppercase tracking-wide text-on-surface-muted">
        {title}
      </h2>
      <div className="overflow-hidden rounded-2xl bg-surface-container">
        {children}
      </div>
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      {children}
    </div>
  );
}

function Divider() {
  return <div className="mx-4 h-px bg-outline/20" />;
}
