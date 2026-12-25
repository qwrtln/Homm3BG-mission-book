#import "/lib/book.typ": *

#cover(
  "layout/cover.jpg",
  title: "layout/cover_title.png",
  subtitle: per-language("layout/cover_subtitle.png", "picture of the subtitle"),
  subtitle-width: per-language(357.2pt, "width of the subtitle"),
)
