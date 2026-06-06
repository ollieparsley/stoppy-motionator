import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { IconButton } from '../components/ui/IconButton';
import { ProgressBar } from '../components/ui/ProgressBar';
import { ProjectCard } from '../components/ProjectCard';
import { NewProjectDialog } from './NewProjectDialog';
import { StorageWarning } from './StorageWarning';
import { useProjectsStore } from '../store/useProjectsStore';
import { formatBytes, pluralize } from '../lib/format';
import { isLowOnSpace, usedFraction } from '../lib/storage-quota';

/** Home / Project Library — the persistent root screen (PRD §3, screens §5–6). */
export function Home() {
  const navigate = useNavigate();
  const { projects, storage, create, rename, duplicate, remove } =
    useProjectsStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [warningDismissed, setWarningDismissed] = useState(false);

  useEffect(() => {
    void useProjectsStore.getState().refreshStorage();
  }, []);

  const showWarning =
    !warningDismissed && isLowOnSpace(storage) && projects.length > 0;

  const openProject = (id: string) => navigate(`/studio/${id}`);

  const handleCreate = async (input: Parameters<typeof create>[0]) => {
    const project = await create(input);
    setDialogOpen(false);
    openProject(project.id);
  };

  return (
    <div className="flex h-full flex-col bg-surface">
      <header className="flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Icon name="movie_edit" className="text-2xl text-brand-500" filled />
          <h1 className="font-display text-lg font-bold">Stoppy Motionator</h1>
        </div>
        <IconButton
          icon="settings"
          label="Settings"
          onClick={() => navigate('/settings')}
        />
      </header>

      <main className="flex-1 overflow-y-auto px-4 pb-24">
        {projects.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-6 flex h-32 w-32 items-center justify-center rounded-full bg-brand-100">
              <Icon
                name="movie_filter"
                className="text-6xl text-brand-500"
                filled
              />
            </div>
            <h2 className="mb-2 text-2xl font-black">No projects yet</h2>
            <p className="mb-6 max-w-xs text-on-surface-muted">
              Start your first stop-motion animation.
            </p>
            <Button size="lg" onClick={() => setDialogOpen(true)}>
              <Icon name="add" /> Create project
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between py-4">
              <h2 className="text-xl font-bold">Studio Projects</h2>
              <span className="text-sm text-on-surface-muted">
                {pluralize(projects.length, 'project')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onOpen={() => openProject(project.id)}
                  onRename={(name) => void rename(project.id, name)}
                  onDuplicate={() => void duplicate(project.id)}
                  onDelete={() => void remove(project.id)}
                  onExport={() => openProject(project.id)}
                />
              ))}
            </div>
          </>
        )}
      </main>

      {storage.quotaBytes > 0 && (
        <footer className="border-t border-outline/20 px-4 py-2">
          <div className="flex items-center justify-between text-xs text-on-surface-muted">
            <span>
              {formatBytes(storage.usedBytes)} used of{' '}
              {formatBytes(storage.quotaBytes)}
            </span>
          </div>
          <ProgressBar
            value={usedFraction(storage)}
            label="Storage used"
            className="mt-1 h-1.5"
          />
        </footer>
      )}

      {projects.length > 0 && (
        <button
          aria-label="New project"
          onClick={() => setDialogOpen(true)}
          className="fixed bottom-6 right-6 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-white shadow-lg transition-transform hover:bg-brand-600 active:scale-95"
        >
          <Icon name="add" className="text-3xl" />
        </button>
      )}

      <NewProjectDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreate={handleCreate}
      />

      <StorageWarning
        open={showWarning}
        estimate={storage}
        onManage={() => {
          setWarningDismissed(true);
          navigate('/settings');
        }}
        onDismiss={() => setWarningDismissed(true)}
      />
    </div>
  );
}
