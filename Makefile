SHELL := /bin/bash

bookmarklet.js: moxfield-updater.js
	grep -v '^[/ ]\*' moxfield-updater.js | cat <((echo -n "javascript:")) - | tr -d '\n' > bookmarklet.js
