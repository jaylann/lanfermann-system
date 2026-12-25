/*
 * A part whose stylesheet the app does not import is drawn without its styles and no error is
 * thrown. In development the page says so: `ThemeScript` adds this to its own script: it looks for
 * parts of a family (src/entries/) whose file is missing. It is text for the page's own <head>, so
 * no part has to know of it, and nothing of it is in a production build.
 */

/**
 * The parts of each family by the slot of their outermost element, as `data-slot` has it: those that
 * may stand without another one of the list. A part that two families register stands with the one
 * the README names it under. The other one has it in `borrowedParts` and comes first here, so that
 * the part counts as served when its turn comes.
 */
export const entryParts = {
  database: "database-view",
  app:
    "action-bar app-frame-preview app-shell detail-pane dock-stack editable-name file-drop-area " +
    "file-grid file-kind-symbol file-thumb file-thumb-stack file-tile media-preview " +
    "page-header reflow-grid reflow-grid-skeleton save-bar search-dock sidebar sticky-rail",
  assistant:
    "attachment conversation message prompt-input source-card source-list source-reference trace " +
    "written-provenance written-summary written-text",
  charts:
    "bar-chart bar-list bullet dumbbell expectation expectation-row funnel funnel-doors " +
    "funnel-river heat-grid heat-legend heatmap impact-fan impact-stairs of-hundred outlier-list " +
    "outlier-plot rank rate-chart sankey segmented-bar series-swatch shortfall sparkline " +
    "time-series-chart timeline track-record tracker waterfall within-limits world-map zone-grid",
};

/** What a family registers for its own parts that belongs to another one. */
export const borrowedParts = {
  database:
    "action-bar dock-stack editable-name file-kind-symbol file-thumb file-thumb-stack search-dock",
};

/**
 * The script. It says nothing where `base.css` is not there (an app on `styles.css`, which has
 * everything) or while a stylesheet is on its way, and names a family once. A borrowed part is
 * served by either family, and by one that has just been named.
 *
 * Put together when it is asked for: a production build then sees that nobody does, and drops the
 * list with it.
 */
export const entryHint = () => `(function(parts,borrowed){
  var said={},timer;
  function has(name){
    return !!getComputedStyle(document.documentElement).getPropertyValue("--lf-entry-"+name).trim();
  }
  function look(){
    timer=0;
    if([].some.call(document.querySelectorAll('link[rel~="stylesheet"]'),function(link){
      return !link.sheet&&!link.disabled;
    }))return later();
    if(!has("base"))return;
    var served=[];
    Object.keys(parts).forEach(function(name){
      var part=!said[name]&&!has(name)&&parts[name].split(" ").filter(function(slot){
        return served.indexOf(slot)<0&&document.querySelector('[data-slot="'+slot+'"]');
      })[0];
      if(part||said[name]||has(name))served=served.concat((borrowed[name]||"").split(" "));
      if(!part)return;
      said[name]=1;
      console.error('@lanfermann/ui: data-slot="'+part+'" is on this page without its styles. Below "@lanfermann/ui/base.css" in your stylesheet, add: @import "@lanfermann/ui/'+name+'.css";');
    });
  }
  function later(){timer=timer||setTimeout(look,1000)}
  addEventListener("load",function(){
    later();
    new MutationObserver(later).observe(document.documentElement,{childList:true,subtree:true});
  });
})(${JSON.stringify(entryParts)},${JSON.stringify(borrowedParts)})`;
