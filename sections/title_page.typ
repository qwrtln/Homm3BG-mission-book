#import "/lib/book.typ": *

#cover(
  "layout/cover.jpg",
  title: "layout/cover_title.png",
  subtitle: per-language(
    "layout/cover_subtitle.png",
    pl: "/translations/art/pl/cover_subtitle.png",
    fr: "/translations/art/fr/cover_subtitle.png",
    cs: "/translations/art/cs/cover_subtitle.png",
    ru: "/translations/art/ru/cover_subtitle.png",
  ),
  subtitle-width: per-language(357.2pt, cs: 297.7pt, ru: 476.3pt),
)
