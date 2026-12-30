// The Draft Scenarios booklet, in book order.
// To build it, see docs/scripts.md:  ./run.sh tools/build.sh --drafts
#import "/lib/book.typ": *

#show: mission-book.with(title: [Heroes of Might & Magic III Fan-Made Draft Scenarios])

// Settings for a PDF with one Scenario only, given by tools/build.sh.
#let scenario-file = sys.inputs.at("scenario", default: none)

#if scenario-file != none {
  add(scenario-file)
  if "feedback" in sys.inputs { add("sections/feedback_page") }
} else [
  #add("draft-scenarios/sections/title_page")
  #add("draft-scenarios/sections/intro_and_toc")

  #scenario-group([Coops], "layout/coops.png")
  #add("draft-scenarios/coops/the_valley_of_wild_magic")

  #scenario-group([Clash], "layout/clash.png")
  #add("draft-scenarios/clash/secret_bomb_stash")
  #add("draft-scenarios/clash/treasure_island")
  #add("draft-scenarios/clash/dragon_valley")
  #add("draft-scenarios/clash/shattered_alliance")
  #add("draft-scenarios/clash/dragnarok")
  #add("draft-scenarios/clash/race_for_the_dragon_isle")
  #add("draft-scenarios/clash/obelisk")
  #add("draft-scenarios/clash/blood_for_ore")
  #add("draft-scenarios/clash/king_of_the_hill")
  #add("draft-scenarios/clash/rise_from_exile")
  #add("draft-scenarios/clash/controlled_chaos")
  #add("draft-scenarios/clash/three_monoliths")

  #scenario-group([Alliances], "layout/alliance.png")
  #add("draft-scenarios/alliances/gold_rush")
  #add("draft-scenarios/alliances/brothers_in_arms")

  #scenario-group([Campaigns], "layout/campaigns.png")
  #add("draft-scenarios/campaigns/rampart_graduation_exercise")
  #add("draft-scenarios/campaigns/rampart_cutthroats")

  #add("draft-scenarios/sections/coop_campaign_rules")
  #add("draft-scenarios/sections/credits")
  #add("draft-scenarios/sections/back_cover")
]
