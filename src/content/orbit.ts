/* ORBIT, as the lab site shows it: in its own words, and pointing to
   its own site, which is where the product lives. The lab site draws it
   with the home page's own fused dots, not product photos.

   Do not claim here: a personal-AI or agent interface as a feature;
   recording as the headline; anything medical (ECG/AFib detection,
   diagnosis); battery days or recording/GPS hours; price,
   pre-orders or a working prototype; user-swappable modules or a store
   network; "replaces your watch"; SOS or navigation without a phone. */

const site = "https://lab-ambient.github.io/orbit-website/";

export const orbit = {
  name: "ORBIT",
  /* the ORBIT site's own words (its hero) */
  tagline: "Intelligence, in a new form.",
  line: "A wearable you build from modules, around your own day.",
  /* the lab's own target; the only date to give */
  release: "Expected 2028",
  status: "Expected to go on sale in 2028.",
  site,
  /* a way into the ORBIT site, each stop under the site's own heading */
  tour: [
    { label: "Build", title: "Build yours.", text: "Choose the modules and a finish, and see the band.", href: `${site}build/?b=h1&f=alu&s=nato-sand` },
    { label: "Your day", title: "Your day isn’t anyone else’s.", text: "Three bands, for a workday, a hike and sleep.", href: `${site}#days` },
    { label: "Health", title: "It learns your normal.", text: "Sleep, heart rate, blood oxygen and temperature.", href: `${site}#health` },
    { label: "Sensing", title: "What you wear is what it knows.", text: "What each module senses.", href: `${site}#sensing` },
    { label: "App", title: "All in one place.", text: "Where the band’s details wait.", href: `${site}#app` },
    { label: "Finishes", title: "Make it look like yours.", text: "Module finishes and strap colours.", href: `${site}#materials` },
    { label: "Story", title: "Our story.", text: "Why ORBIT, and where it is going.", href: `${site}story/` },
  ],
};
