import { useState } from 'react';
import { PlusIcon, RefreshCw, SearchIcon } from 'lucide-react';
import { toast } from 'sonner';

import type { NoteProjectEntity } from '@later/types';

import { useSetNoteProjectMutation } from '@/features/notes/api/notes.api';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Input } from '@/shared/components/ui/input';
import { Spinner } from '@/shared/components/ui/spinner';
import { useDisplayErrorToast } from '@/shared/hooks/useDisplayErrorToast';

import {
  useCreateProjectMutation,
  useProjectsQuery,
} from '../api/projects.api';
import { PROJECT_NAME_MAX_LENGTH } from '../const/projects.constants';

interface Props {
  noteId: string;
  tickedProjects: NoteProjectEntity[];
  pageProjectId?: string;
}

const ROW_CLASS_NAME =
  'flex h-11 w-full shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-muted md:h-8';

export const ProjectPickerList = ({
  noteId,
  tickedProjects,
  pageProjectId,
}: Props) => {
  const [search, setSearch] = useState('');
  // the rows never move while the picker is open, whatever is ticked meanwhile
  const [firstIds] = useState(() => tickedProjects.map((p) => p.id));
  // shown at once, the card's chips follow when its note is loaded again
  const [tickedIds, setTickedIds] = useState(firstIds);

  // also when something else on the page, like the feed's project filter, holds the projects
  const { data, isError, isFetching, fulfilledTimeStamp, refetch } =
    useProjectsQuery(undefined, { refetchOnMountOrArgChange: true });
  // the cached list can be old, and replacing it would move the rows. So nothing shows
  // until this opening's request has brought a new one
  const [cachedTimeStamp] = useState(fulfilledTimeStamp);
  const isLoaded = fulfilledTimeStamp !== cachedTimeStamp;
  const [setNoteProject] = useSetNoteProjectMutation();
  const [createProject, { isLoading: isCreating }] = useCreateProjectMutation();
  const { displayErrorToast } = useDisplayErrorToast();

  // a created project shows once the list is loaded again
  const isBusy = isCreating || isFetching;
  const projects = isLoaded ? data?.data?.items : undefined;

  const name = search.trim();
  const lowerName = name.toLowerCase();
  const matches = (projects ?? []).filter((p) =>
    p.name.toLowerCase().includes(lowerName),
  );
  const rows = [
    ...matches.filter((p) => firstIds.includes(p.id)),
    ...matches.filter((p) => !firstIds.includes(p.id)),
  ];
  const canCreate =
    !!projects &&
    name.length > 0 &&
    name.length <= PROJECT_NAME_MAX_LENGTH &&
    !projects.some((p) => p.name.toLowerCase() === lowerName);

  const onToggle = async (projectId: string, isTicked: boolean) => {
    const setTicked = (isOn: boolean) => {
      setTickedIds((prev) =>
        isOn ? [...prev, projectId] : prev.filter((id) => id !== projectId),
      );
    };

    setTicked(isTicked);
    try {
      await setNoteProject({ noteId, projectId, isTicked }).unwrap();
      // the card leaves the project's page, and this picker closes with it
      if (!isTicked && projectId === pageProjectId) {
        toast('Removed from this project', {
          action: {
            label: 'Undo',
            onClick: () => void onToggle(projectId, true),
          },
        });
      }
    } catch (e) {
      console.error('Change note projects error:', e);
      displayErrorToast(e, "Couldn't change the note's projects");
      setTicked(!isTicked);
    }
  };

  const onCreate = async () => {
    if (!canCreate || isBusy) {
      return;
    }

    try {
      const response = await createProject({ body: { name } }).unwrap();
      if (response.data) {
        await onToggle(response.data.id, true);
      }
    } catch (e) {
      console.error('Create project error:', e);
      displayErrorToast(e, 'Project create failed');
    }
  };

  const renderList = () => {
    if (!projects && isError) {
      return (
        <div className="flex flex-col items-center gap-3 px-4 py-6 text-center text-sm text-muted-foreground">
          <span>Couldn&apos;t load the projects</span>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            <RefreshCw className="size-4" />
            Try again
          </Button>
        </div>
      );
    }

    if (!projects) {
      return (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      );
    }

    return (
      <>
        {rows.map((project) => (
          <label key={project.id} className={ROW_CLASS_NAME}>
            <Checkbox
              checked={tickedIds.includes(project.id)}
              onCheckedChange={(checked) =>
                void onToggle(project.id, checked === true)
              }
            />
            <span className="truncate" title={project.name}>
              {project.name}
            </span>
          </label>
        ))}
        {!projects.length && !name && (
          <p className="px-2 py-4 text-center text-sm text-muted-foreground">
            No projects yet
          </p>
        )}
        {canCreate && (
          <button
            type="button"
            className={`${ROW_CLASS_NAME} outline-none focus-visible:bg-muted disabled:opacity-50`}
            disabled={isBusy}
            onClick={() => void onCreate()}
          >
            {isBusy ? <Spinner /> : <PlusIcon className="size-4 shrink-0" />}
            <span className="truncate">Create &apos;{name}&apos;</span>
          </button>
        )}
      </>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1">
      <div className="relative mx-4">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        {/* readOnly instead of disabled while creating, keeps the focus */}
        <Input
          value={search}
          className="h-10 pl-8 md:h-8"
          aria-label="Find or create a project"
          placeholder="Find or create a project"
          autoComplete="off"
          readOnly={isCreating}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              // with a match, Enter would create a near-duplicate of it
              if (!rows.length) {
                void onCreate();
              }
            }
          }}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-2 py-1.5">
        {renderList()}
      </div>
    </div>
  );
};
