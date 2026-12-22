// The Mission Book, in book order.
// To build it, see docs/scripts.md:  ./run.sh tools/build.sh [language]
#import "/lib/book.typ": *

#show: mission-book.with(title: book-title)

// Settings for a PDF with one Scenario only, given by tools/build.sh.
#let scenario-file = sys.inputs.at("scenario", default: none)

#if scenario-file != none {
  include translated(scenario-file)
  if "feedback" in sys.inputs {
    pagebreak(weak: true)
    include translated("sections/feedback_page")
  }
} else [
  #include translated("sections/title_page")
  #add("sections/intro_and_toc")
  #add("sections/introduction")

  #scenario-group(coops-title, "layout/coops.png")
  #add("coops/sentinels")
  #add("coops/titans_stronghold")
  #add("coops/emerald_island")
  #add("coops/wandering_dragons")
  #add("coops/close_to_enemies")
  #add("coops/stand_united")
  #add("coops/the_ambushed_accord")

  #scenario-group(clash-title, "layout/clash.png")
  #add("clash/bloody_grail")
  #add("clash/trial_by_combat")
  #add("clash/astral_run")
  #add("clash/chain_link")
  #add("clash/force_of_will")
  #add("clash/the_fractured_kingdoms")
  #add("clash/arcane_artillery")
  #add("clash/mystical_foreland")
  #add("clash/dragoncurse_castle")
  #add("clash/the_hunt")

  #add("sections/random_scenario")

  #scenario-group(campaigns-title, "layout/campaigns.png")
  #add("campaigns/castle_greek_gift")
  #add("campaigns/castle_sicilian_dragon")
  #add("campaigns/castle_two_knights_defense")
  #add("campaigns/inferno_devilish_plan")
  #add("campaigns/inferno_steadwicks_fall")
  #add("campaigns/inferno_deal_with_the_devil")

  #add("sections/competitive_play")
  #add("sections/credits")
  #add("sections/notes")
  #add("sections/back_cover")
]
