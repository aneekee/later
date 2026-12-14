This task is about defining the requirements.

As a result, I want to get:

1. Usage scenarios;
2. Concrete reqirements;
3. Design solution;

---

Right now it covers creating fleeting notes and scrolling throught them with categorisation by tiers.

There are two general usage scenarios, and now the app partially covers then:

1. Creating notes. Someone reads a book, works, or just randomly gets an idea and quickly puts it to the system so they can process it;
2. Processing notes. Someone has a free minute and they scroll through their existing notes and add tiers to notes which affect their postion in feed;

Overall, creating notes is fine and the processing notes should be improved.

For now, I see processing notes the follwing way: in the evening I have about 1-2 hours, so I open the app and start scrolling through the notes.
I update params of notes in the feed, delete obsolette ones, create connection betewen similar notes, make them more advanced.
I pick a couple ones and start researching on them: looking for information, thinking about it, making test projects and so on.
In the result I write results as bigger permanent notes in a separate obsidian vault manually.

I think the most useful would be the "finding similar notes and grouping them; creating connections between the notes" -- it'd help me to reasearch a bigger problem from different angles + notes will be more structured.

I have some thoughts on it:

1. Search bar + filters.
   I have a pretty strong feeling here, it makes sense and it's pretty easy to do, I just put the input search to the feed page and add a query params. Filters can be the same.
   I think the design can be the same as in X: feed with posts is slightly to the left, the search + filters block is slightly to the right.
   The only potential complication here is adding an advanved search by meaning -- for "AI" search query it should return posts that don't contain "AI" but "Artificial Intelligence".
   I'm fine with addressing it later though.

   The only concern I have here is Feed page is mainly for the scrolling notes; will it be fine to have both scrolling and searching/filtering in the same screen?
   Don't I need to add a new Explore tab for searching like X does?

2. Grouping notes.
   I need to somehow get multiple notes together. I don't have strong feelings about each, and in this branch I need to clarify and finalize it.

   2.1. Projects.
   The first I come up with.
   I create a new entity Project (a table + Nest.js module + React feature and page) with CRUD operations.
   There will be a projects table and a detail view for each project containing it's notes. A note may be assigned to multiple projects.
   Then I can link existing notes to projects (add a projects input to note card AND a note input to a project page).

   The notes processing with projects would be me scrolling through notes and attaching them to projects.
   Then I open the project and try to match notes, see how they work together; do research and create more advanced notes in my Obsidian vault manually.
   After I finish with a topic I delete a project.
   Deleting a project would delete all it's notes that don't have other prohects.

   I was also thinking about not showing notes with projects in the main feed, because they are currently in a different stage of review, but it may be simply solved via a filter.

   The concern I have is probably the projects feature is too massive for this task -- probably there is a more elegant solution.
   Also, I'm not sure about the designs of the projects, as it introduces a new UI for working with notes: do I need to keep the tiers and deleting inside of the project? do I need to add something project-specific to notes?

   2.2. Tags.
   It's a solution for grouping the notes, alternative to projects.
   I'd just add a separate row/input to the Note's card and I'd add there "#ai"-like tags.
   Looking through a topic would be just adding a target tag in a search/filter and observing it in the Feed page, but I'm not sure if it'll be a better UI than projects.

   It's easier that projects because I don't have to create a new entity with CRUDs, but I'd spend more time on deduplication tags.
   It's also easier to use tags for search, maybe it makes sense to just do it separately after the projects only for search.

   2.3. Links.
   I want to start from the simple parent-child relation between notes: I can add a child note to an existing note, and I can add an existing note as a child to another existing note.
   Maybe I can even replace the projects/tags stuff via note details page -- each note with children notes would have one with it's own content and child note as a list?
   For this I would need adding human-readable codes to notes though, to simplify the linking.

Here are my ideas, I'd like to go through them and find a highest ROI solution for processing notes scenario.
