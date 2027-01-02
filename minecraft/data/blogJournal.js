const blog = "https://blog.russel.is-a.dev";

export const journalPosition = [4.35, 0, -1.0];

// Short descriptions for the in-world index. The full posts open on the blog.
export const journalPosts = [
  [
    "The Plot Thickens",
    "Dec 31, 2026",
    "December, romcoms, football and a new year.",
    "the-plot-thickens",
  ],
  [
    "We fell in code in October",
    "Nov 18, 2026",
    "A month of projects, a hackathon and life in the village.",
    "we-fell-in-code-in-october",
  ],
  [
    "Yhprum’s Law",
    "Aug 31, 2026",
    "A longer personal post catching up on the past few months.",
    "yhprums-law",
  ],
  ["vpSSH", "Jun 8, 2026", "Getting comfortable with virtual private servers and SSH.", "vpssh"],
  [
    "6'1/10 human being",
    "May 14, 2026",
    "A third hackathon loss and a rethink of what it means to be impressive.",
    "6-1-10-human-being",
  ],
  [
    "20 days before 21",
    "Mar 2, 2026",
    "A note from the weeks before turning twenty-one.",
    "20-days-before-21",
  ],
  [
    "The Long Stride",
    "Dec 30, 2025",
    "From running as football punishment to running first thing in the morning.",
    "the-long-stride",
  ],
  [
    "The Linux Experience",
    "Nov 20, 2025",
    "Trying different Linux distros before settling into Arch and Hyprland.",
    "linux-experience",
  ],
  [
    "Munnar should be spelt 'Moonar'",
    "Oct 26, 2025",
    "A Munnar trip that starts with a broken pair of glasses.",
    "munnar-trip",
  ],
  ["Sitcoms", "Oct 15, 2025", "A collection of sitcoms I enjoy watching.", "sitcoms"],
  [
    "How Not to Accept Defeat 101",
    "Sep 18, 2025",
    "A college competition and the disappointment of missing its top forty.",
    "not-accept-defeat",
  ],
  [
    "So the Voices Told Me to Write This",
    "Aug 1, 2025",
    "The first post, and finally a reason to start a blog.",
    "voices-told-me-to-write",
  ],
].map(([title, date, summary, slug]) => ({ title, date, summary, url: `${blog}/blog/${slug}` }));
