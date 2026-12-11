# The feed is ranked once per visit, and the browser keeps the order

Opening the feed ranks all of the user's notes once and returns their ids. The web app keeps this list for the visit, loads notes from it by position, and marks them as seen in a separate request after they arrive (#183). Before this, each page ranked the notes by when they were last seen and then changed that same value, so the order moved while the user scrolled. That caused repeats, lost notes, tabs taking each other's notes, and the request storm in #180. Now loading changes nothing, and a seen mark only shapes the next visit's order.

## Considered Options

- **A feed table kept up to date on every note write (CQRS):** rejected. Each user is the only reader of their own notes, so there's nothing to fan out. The rank depends on the time since a note was last seen, so a stored order goes out of date. Every write path would also have to keep the table in sync, and paging would still need a fixed list on top.
- **A list saved on the server for each visit:** rejected for now. It sends less data, but it needs two tables, a migration and rules for removing old lists. It's the way forward if the list of ids gets too big to send.
- **A cursor holding the time the visit started:** rejected. Paging would still depend on the last-seen time, so a lost response would still hide notes, and two tabs would still split the notes between them.
- **Marking notes as seen while they load:** rejected. A response lost after the marks were saved would mark notes the user never saw.

## Consequences

- Each visit downloads every note id once, about 37 bytes per note, or about 55 KB for 1,400 notes.
- A tier change, a new note or a seen mark affects the order from the next visit on. Within a visit, the order stays fixed.
- A failed seen mark isn't sent again, so those notes may come back early in the next visit.
