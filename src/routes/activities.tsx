import { createFileRoute, redirect } from '@tanstack/react-router';

// Retired games page: old bookmarks return to the core calling experience.
export const Route = createFileRoute('/activities')({
  beforeLoad: () => { throw redirect({ to: '/', statusCode: 308, replace: true }); },
});
