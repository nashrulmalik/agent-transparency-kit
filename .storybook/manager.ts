import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

const PROJECT = "Agent Transparency Kit";

addons.setConfig({
  theme: create({
    base: "light",
    brandTitle: PROJECT,
    brandUrl: "https://github.com/nashrulmalik/agent-transparency-kit",
    brandTarget: "_blank",
  }),
});

/*
 * Storybook hard-codes "⋅ Storybook" into the tab title it sets for each page,
 * and brandTitle does not change it. Rewrite it to the project name, and drop
 * the repeated name of standalone docs pages ("Introduction - Introduction").
 */
function renameTitle() {
  const next = document.title
    .replace(/^(?:.+ - )?Storybook$/, PROJECT)
    .replace(/ ⋅ Storybook$/, ` ⋅ ${PROJECT}`)
    .replace(/^(.+) - \1 ⋅ /, "$1 ⋅ ");
  if (next !== document.title) document.title = next;
}

new MutationObserver(renameTitle).observe(document.head, {
  childList: true,
  subtree: true,
  characterData: true,
});
renameTitle();
