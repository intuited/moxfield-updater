#### moxfield-updater ####

This is a bookmarklet intended to allow updating of Moxfield decks from Arena exports without clobbering local tags.

Currently I'm not aware of any way to do this using the Moxfield interface, so I wrote this code.

The process followed by the script is pretty simple:

- Parse the existing decklist in Moxfield and the one from Arena
- Check for card names that are the same in both lists
- Cards in both lists retain their tags; ones in the old list and not the new one get dropped

## Installation ##

- Open up the file `bookmarklet.js` in this repository and copy all the text to clipboard.
- Make a new bookmark in your bookmarks bar and paste the copied text into the URL field.

## Usage ##

Due to some annoying technical constraints, it's a little annoying to use this thing.
Bookmarklets don't have read access to clipboard contents, so you'll have to paste your text into the console
by assigning it to a variable.  This takes the form

    var arenaDecklist = `{PASTED DECKLIST
    WHICH WILL
    CONTAIN
    LINE BREAKS}`

The variable **must** be called `arenaDecklist`, and you must surround the list with backquotes.

Note that some/all browser consoles will annoyingly autofill a second pair of backquotes if you type the final backquote,
so maybe just hit Enter at that point.

The workflow, at least on Firefox, is:

- In Arena, export the decklist
- Go to Moxfield, log in, open the deck you want to update, and click **Bulk Edit**
- Click on the bookmarklet that you've dragged up to your bookmarks bar
- It will bring up an alert window and prompt you to paste the list into the console.
- **Leave the alert window up** and hit `CTRL-SHIFT-K` to open the web console.
- Type in the decklist as shown above, starting with `var arenaDecklist`; hit Enter
- Click OK on the alert dialog
- The script will now bring up a list of changes so you can confirm it's actually working as expected
- Click OK on *that* alert dialog
- At this point you need to give the text area with the decklist focus, and may need to hit space and then backspace, to let the browser know that something's changed—otherwise, it won't save any changes when you click Save.
- Click Save.

## Caveats ##

I've conducted extremely minimal testing at this point and suspect there may be issues processing some decklists.
It probably won't blow away your tags, but it's probably a good idea to duplicate the decklist on Moxfield first.
Feedback with problematic cards is welcome, as are suggestions on ways to streamline the worflow.
