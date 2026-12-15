import { useRef, useState } from 'react';
import { PlusIcon, RefreshCw, SearchIcon } from 'lucide-react';

import type { NoteProjectEntity, ProjectEntity } from '@later/types';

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
  tickedProjects: NoteProjectEntity[];
  onToggle: (project: NoteProjectEntity, isTicked: boolean) => void;
}

const ROW_CLASS_NAME =
  'flex h-11 w-full shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-muted md:h-8';

export const ProjectPickerList = ({ tickedProjects, onToggle }: Props) => {
  const [search, setSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  // the rows never move while the picker is open, whatever is ticked meanwhile
  const [firstIds] = useState(() => new Set(tickedProjects.map((p) => p.id)));
  // the cache patch comes a frame after the response, show a created project until then
  const [created, setCreated] = useState<ProjectEntity>();

  const { data, isError, refetch } = useProjectsQuery(undefined);
  const [createProject, { isLoading: isCreating }] = useCreateProjectMutation();
  const { displayErrorToast } = useDisplayErrorToast();

  const loaded = data?.data?.items;
  const projects =
    loaded && created && !loaded.some((p) => p.id === created.id)
      ? [created, ...loaded]
      : loaded;

  const name = search.trim();
  const lowerName = name.toLowerCase();
  const matches = (projects ?? []).filter((p) =>
    p.name.toLowerCase().includes(lowerName),
  );
  const rows = [
    ...matches.filter((p) => firstIds.has(p.id)),
    ...matches.filter((p) => !firstIds.has(p.id)),
  ];
  const canCreate =
    !!projects &&
    name.length > 0 &&
    name.length <= PROJECT_NAME_MAX_LENGTH &&
    !projects.some((p) => p.name.toLowerCase() === lowerName);

  const onCreate = async () => {
    if (!canCreate || isCreating) {
      return;
    }

    try {
      const response = await createProject({ body: { name } }).unwrap();
      if (response.data) {
        const project = response.data;
        setCreated(project);
        onToggle({ id: project.id, name: project.name }, true);
        // the Create option took the focus on click and goes away
        if (document.activeElement === document.body) {
          searchRef.current?.focus();
        }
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
              checked={tickedProjects.some((p) => p.id === project.id)}
              onCheckedChange={(checked) =>
                onToggle(
                  { id: project.id, name: project.name },
                  checked === true,
                )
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
            disabled={isCreating}
            onClick={() => void onCreate()}
          >
            {isCreating ? (
              <Spinner />
            ) : (
              <PlusIcon className="size-4 shrink-0" />
            )}
            <span className="truncate">Create &apos;{name}&apos;</span>
          </button>
        )}
      </>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1">
      <div className="relative mx-4 md:mx-2.5">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        {/* readOnly instead of disabled while creating, keeps the focus */}
        <Input
          ref={searchRef}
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
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-2 py-1.5 md:max-h-72 md:px-1.5">
        {renderList()}
      </div>
    </div>
  );
};
