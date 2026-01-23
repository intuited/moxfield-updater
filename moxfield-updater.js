/* Bookmarklet to update deck lists on moxfield from Arena exports without breaking defined local tags
 *
 * USAGE: run from the Bulk Edit screen (e.g. https://moxfield.com/decks/{UUID_OF_YOUR_DECK}/edit)
 */

var textareaSelector = "textarea#board";
var textarea = document.querySelector(textareaSelector);

function repMoxfield(card) {
  /* decklist string for a Moxfield card */
  let cardStr = `${card.quantity} ${card.name} (${card.set}) ${card.id}`;
  if (card.tags !== "") {
    cardStr += ` ${card.tags}`;
  }
  return cardStr;
}
function repArena(card) {
  /* decklist string for an Arena card */
  return `${card.quantity} ${card.name} (${card.set}) ${card.id}`;
}

function createArenaPasteDialog() {
  d = document.createElement('dialog');
  d.id = 'decklist-paste-target';
  d.innerHTML = `
    <p>Paste your exported Arena decklist below:</p>
    <textarea id="arena-decklist"></textarea>
    <button id="arena-decklist-submit">Submit</button>`;
  document.getElementById('maincontent').appendChild(d);
  d.showModal();
  document.getElementById('arena-decklist-submit').addEventListener('click', () => {
    var moxfield = getMoxfieldDeck();
    console.log('moxfield deck:', moxfield);
    var arenaDecklist = document.getElementById('arena-decklist').value;
    console.log('arenaDecklist:', arenaDecklist);
    var arena = processArenaDecklist(arenaDecklist);
    console.log('arena deck:', arena);
    var [unmatchedMoxfield, unmatchedArena, newDecklist] = processDecks(moxfield, arena);
    console.log('[unmatchedMoxfield, unmatchedArena, newDecklist]:', [unmatchedMoxfield, unmatchedArena, newDecklist]);
    /*
    */
    d.close();
    displayDelta(unmatchedMoxfield, unmatchedArena);
    rewriteTextarea(newDecklist);
    /*
    */
  });
  d.addEventListener('close', () => { d.remove(); });
  return 6;
}

function getMoxfieldDeck() {
  /* Step 1: grab moxfield's current version of the deck from the big edit box
   *  - split into lines
   *  - parse quantity, card name, set, ID, tags
   *  - discard any "A-" before the ID because Arena decklists don't have this
   *  - discard characters in card name after any existing '/'
   *    - this is because split cards are represented differently in Arena decklists
   */
  /* this one didn't work
   * const moxfieldRE = /(?<quantity>\d+) (?<name>.*(?= \([A-Z]{3}\))) \((?<set>[A-Z]{3})\) (?<id>\d+) ?(?<tags>.*)/;
   */
  /* this one fails on 4-letter Alchemy setlists used by moxfield like YOTJ
   * const moxfieldRE = /(?<quantity>\d+) (?<name>.*(?= \()) \((?<set>[A-Z0-9]{3})\) (?:A-)?(?<id>\d+) ?(?<tags>.*)/;
   */
  var moxfieldRE = /(?<quantity>\d+) (?<name>.*(?= \()) \((?<set>[^)]*)\) (?:A-)?(?<id>\d+) ?(?<tags>.*)/;
  var moxfieldRawText = textarea.textContent;
  var moxfieldLines = moxfieldRawText.split("\n");
  var matches = moxfieldLines.map( line => moxfieldRE.exec(line) );
  var moxfield = matches.map( match => match.groups );
  for (const card of moxfield) { card.name = card.name.replace(/ \/.*/, ""); };
  return moxfield;
}

function promptForConsoleEntryOfDecklist() {
  /* Step 2: get the Arena export from the system clipboard
   *  - Browser restrictions prevent clipboard read access by bookmarklets
   *    - the prompt() function changes newlines to spaces
   *    - so for now we're just getting the user to store the clipboard contents to a global variable using the JS console
   */

  console.log('Assign the decklist to the variable `arenaDecklist` by following this example:\n\nvar arenaDecklist = `{PASTED DECKLIST}`');
  var arenaDecklist = getArenaDecklist();
  throw new Error("just testing the dialog rn");
  alert("Open the JS console with CTRL-SHIFT-K (under Firefox) and paste in your decklist, assigning it to the variable arenaDecklist.  I.E:\n\n    var arenaDecklist = `{PASTED DECKLIST}`\n\nThe decklist MUST be surrounded by backticks as shown above.  Click OK once this is done.");
  if (typeof arenaDecklist === 'undefined') {
    alert("Please run the bookmarklet again once you've pasted the Arena decklist into the console.");
    throw new Error("arenaDecklist variable not defined.");
  }
}
function processArenaDecklist(arenaDecklist) {
  /* Render the raw decklist into a list
   *  - trim off everything before the mainboard to make Brawl decks work
   *  - split into lines
   *  - parse quantity, card name, set, ID
   *  - discard characters in card name after any existing '/'
   */
  arenaDecklist = arenaDecklist.trim();
  console.log('arenaDecklist:', arenaDecklist);
  try {
    var startOfMaindeck = arenaDecklist.match(/^Deck$/m).index;
  } catch (e) {
    let msg = "Pasted decklist didn't contain a 'Deck' line indicating start of maindeck.";
    alert(msg);
    throw new Error(msg);
  }
  arenaDecklist = arenaDecklist.slice(startOfMaindeck);
  var arenaLines = arenaDecklist.split("\n").slice(1); /* cut off the first line that just contains "Deck" */
  var arenaRE = /(?<quantity>\d+) (?<name>.*(?= \()) \((?<set>[^)]*)\) (?<id>\d+)/;
  var arena = arenaLines.map( line => arenaRE.exec(line).groups );
  return arena;
}

function processDecks(moxfield, arena) {
  /* Step 3: traverse Arena export, adding cards to the output list
   *  - if a card's name is also in the moxfield list,
   *    - use the moxfield item data, including the tags, to generate the text line
   *    - delete that item from the moxfield list
   *  - if it's not,
   *    - generate its text line from the arena data
   *    - put it in the `unmatched` list
   */

  var newDecklist = [];
  var unmatched = [];

  for (const card of arena) {
    let moxfieldIndex = null;
    for (const i in moxfield) {
      if (moxfield[i].name === card.name) {
        moxfieldIndex = i;
      }
    }
    if (moxfieldIndex !== null) {
      /* if the card name from the Arena list matches one in the Moxfield list,
       * use the moxfield data (including tags) for the line in the new decklist
       */
      newDecklist.push(repMoxfield(moxfield[moxfieldIndex]));
      /* and delete the item from the moxfield list */
      moxfield.splice(moxfieldIndex, 1);
    } else {
      /* otherwise, use the arena data */
      newDecklist.push(repArena(card));
      /* and add the card data to the `unmatched` list */
      unmatched.push(card);
    }
  }

  return [moxfield, unmatched, newDecklist];
}

function displayDelta(moxfield, unmatched) {
  /* Step 4: alert user of any failed matches
   *  - alert box or something, showing the `unmatched` list as well as the remaining items in the `moxfield` list
   */
  if (unmatched.length > 0 || moxfield.length > 0) {
    let moxfieldRemaining = moxfield.map(repMoxfield).join('\n');
    let arenaUnmatched = unmatched.map(repArena).join('\n');
    let msg = `Updated decklist merged.  Changes:\n\nNewly added from Arena list:\n${arenaUnmatched}\n\nDropped from Moxfield list:\n${moxfieldRemaining}`;
    console.log(msg);
    alert(msg);
  }
}

function rewriteTextarea(newDecklist) {
  /* Step 5: replace contents of moxfield edit box
   *  - just fill it in
   */
  textarea.value = newDecklist.join("\n");
}

createArenaPasteDialog();

null; /* return this just to ensure we don't rewrite the page */

/* TODO
 *  x provide better way to paste in new decklist
 *  - always use quantity from Arena list (in case e.g. land counts change)
 *  - fix issue where you need to focus the textedit control or edit it directly to make the changes go through
 *  - encapsulate the code so we don't clobber global variables
 *  - get minify working without errors
 *  - see if JQuery UI is available and figure out how to use it to present a dialog for multiline clipboard paste input
 *  - figure out the workflow for pasting in the decklist under Chrome and modify the alert dialog accordingly
 *  - check for stuff after the mainboard and remove it
 *  - handle decks with sideboards if they don't already work
 */
