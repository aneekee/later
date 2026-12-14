# Projects are labels with a page, not folders

A project groups a user's notes for one topic of deep work. A note can be in any number of projects, or in none, and several projects can be active at once (#186). Notes in a project keep rotating in the feed like any other note, and their cards show one chip per project. Each project also has a page of its own, which lists all of its notes in a stable order, highest tier first and then oldest first, and marks nothing as seen. Chats taught the lesson behind this: before #157, every note lived in exactly one chat, and one note often belongs to two topics. So a project is a label on a note, not its home.

## Considered Options

- **A folder, with at most one project per note:** rejected. It's the rule chats had before #157, and it forces a choice when a note fits two topics.
- **Hiding notes that are in a project from the feed:** rejected. The feed would become an inbox of unsorted notes, but the notes of a stalled project would never come back. Unsorted notes are found with a filter instead (ADR 0004).
- **The project page as the feed filtered by the project:** rejected. There would be one list UI, but the order would change on every visit, a note created on the page would only show in the next visit, and reading a project would push its notes to the back of the rotation.
- **Tags:** rejected. There's no entity to manage, but tags need deduplicating, and a topic would only be a filtered feed, with no page of its own for deep work. Tags as a search aid can be reconsidered later.

## Consequences

- The rotation ignores projects. Reading or working on a project page doesn't change when its notes come back in the feed.
- Deleting a project can't simply delete its notes, because some of them may be in another project. Only notes in no other project are candidates.
