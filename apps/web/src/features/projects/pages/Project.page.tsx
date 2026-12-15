import { useParams } from 'react-router';

import { ProjectContainer } from '../components/ProjectContainer';

export const ProjectPage = () => {
  const { projectId = '' } = useParams();

  // keyed, so going to another project through a chip starts clean:
  // no old cards, drafts or "Just added" labels
  return <ProjectContainer key={projectId} projectId={projectId} />;
};
