# Nolef Turns: the words, for AI agents

This folder holds every word on the website in plain text. It is written for an AI agent working for the charity: the person says
what they want in plain English, and the agent makes the change here.

## Working with the person

- Change only what they asked for. Never invent a price, date, name or fact: ask.
- Work on a new branch and open a pull request. Show the before and after in plain words.
- Merge only after they say yes to that change. **Test and Build** must be green first.
- If the check fails, its last lines say in plain words which file and line to fix. Fix it and go on.
- Nothing on the website changes before the merge.

## Where things are

| To change                         | Open                                          |
| --------------------------------- | --------------------------------------------- |
| The yellow banner and the popup   | `announcements.md`                            |
| An event                          | `events/`, one file for each event            |
| A blog post                       | `posts/`, one file for each post              |
| The team                          | `pages/team.md`                               |
| Press and videos                  | `pages/media.md`                              |
| Programs, FAQs, resources         | `pages/programs.md`, `faq.md`, `resources.md` |
| Any other page                    | `pages/`                                      |
| Menu, phone, email, social links  | `site.json` (keep every quote and comma)      |
| Old addresses that should forward | `redirects.txt`                               |

## Add an event

Add a file to `events/`, named with the date first, like `2027-03-14-open-house.md`:

```
---
title: Open House
date: 2027-03-14
time: 5:00 PM - 7:00 PM
place: 3002 Hungary Spring Rd. Ste. 102, Richmond, VA 23228
---

Come and meet the team.
```

Only `title` and `date` are required. For an event of several days add `last day: 2027-03-15`. An
event moves from upcoming to past by itself the day after it ends.

## Write a blog post

The same way, in `posts/`. The name after the date becomes the address, so `2027-02-01-new-office.md`
becomes `/blog/new-office/`.

```
---
title: Our new office
date: 2027-02-01
photo: /media/posts/new-office.jpg
summary: One sentence for the blog list. Leave this line out if you don't want one.
---

Write here. Leave an empty line between paragraphs.
```

## Add a picture

Put the file in a folder of [`public/media/`](../public/media). Use small letters, numbers and hyphens in the name. A photo about 1600 pixels wide is plenty. Then use it
by its address: `/media/posts/new-office.jpg`.

## The banner and the popup

In `announcements.md`, delete the words after `banner:` to take the yellow banner down, or after
`popup heading:` to take the popup down. `popup last day: 2027-01-05` makes the popup stop by itself
after that day.

## How to write

| You write                                          | It shows                       |
| -------------------------------------------------- | ------------------------------ |
| `**bold**`, `_italic_`                             | **bold**, _italic_             |
| `## Heading`                                       | a heading                      |
| `- one` on each line                               | a list                         |
| `[our programs](/programs/)`                       | a link                         |
| `![What the photo shows](/media/posts/photo.jpg)`  | a picture                      |
| `[button: Apply now](/apply/)`                     | a yellow button                |
| `[video: Title](https://www.youtube.com/embed/ID)` | a YouTube video                |
| `+++ Question` (FAQ, Ways to Support, Our Issues)  | a question that opens on press |
